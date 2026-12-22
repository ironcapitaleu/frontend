import { log } from "../../log/log";
import {
	type FeedbackOutcome,
	MAX_CAPTURES,
	MAX_MARK_CAPTURE_BYTES,
	MAX_MARKS,
	MAX_SCREENSHOT_BYTES,
	parseFeedbackReport,
	SCREENSHOT_TYPES,
} from "../report";
import { feedbackIssue } from "./issueBody";
import { feedbackTitle } from "./issueTitle";
import type {
	FeedbackEnvironment,
	HumanCheck,
	IssueScreenshot,
	IssueTracker,
	ReportLimiter,
} from "./ports";
import { visitorId } from "./visitorId";

/** The most bytes of one request: the screenshots, the screenshots of marks, and room for the report. */
export const MAX_REQUEST_BYTES =
	MAX_CAPTURES * MAX_SCREENSHOT_BYTES +
	MAX_MARKS * MAX_MARK_CAPTURE_BYTES +
	256 * 1024;

const STATUS: Record<FeedbackOutcome, number> = {
	filed: 201,
	invalid: 400,
	"not-human": 403,
	limited: 429,
	failed: 502,
};

/** What the handler needs from the function around it. */
export interface FeedbackDependencies {
	readonly issueTracker: IssueTracker;
	readonly humanCheck: HumanCheck;
	readonly limiter: ReportLimiter;
	readonly environment: FeedbackEnvironment;
	/** The secret `FEEDBACK_HASH_KEY`. */
	readonly hashKey: string;
	/** The current time in Unix seconds. */
	readonly nowSeconds: () => number;
}

/**
 * Handles one POST of the feedback panel: a multipart form with the JSON part `report` and the
 * files `capture-0` to `capture-15`. The checks run from the cheapest to the most costly: the
 * size, the report, the screenshots, Turnstile, the limit, and then the issue.
 *
 * @returns A JSON response `{ "outcome": … }` with the status of the outcome.
 */
export async function handleFeedback(
	request: Request,
	dependencies: FeedbackDependencies,
): Promise<Response> {
	return answer(await outcomeOf(request, dependencies));
}

async function outcomeOf(
	request: Request,
	dependencies: FeedbackDependencies,
): Promise<FeedbackOutcome> {
	if (request.method !== "POST") {
		return "invalid";
	}
	const body = await cappedBody(request);
	if (body === null) {
		return "invalid";
	}
	const parsed = await readForm(
		new Response(body, {
			headers: { "Content-Type": request.headers.get("Content-Type") ?? "" },
		}),
	);
	if (parsed === null) {
		return "invalid";
	}
	const { report, screenshots } = parsed;
	const address = request.headers.get("CF-Connecting-IP") ?? "";
	if (!(await dependencies.humanCheck.verify(report.humanToken, address))) {
		return "not-human";
	}
	const visitor = await visitorId(address, dependencies.hashKey);
	const nowSeconds = dependencies.nowSeconds();
	if (!(await dependencies.limiter.allow(visitor, nowSeconds))) {
		return "limited";
	}
	try {
		await dependencies.issueTracker.fileIssue({
			title: feedbackTitle(report, nowSeconds),
			...feedbackIssue(report, dependencies.environment, screenshots),
		});
		return "filed";
	} catch (error) {
		log("error", "feedback_filing_failure", "A feedback report was not filed", {
			environment: dependencies.environment,
			error: error instanceof Error ? error.message : "unknown",
		});
		return "failed";
	}
}

/**
 * The body, or `null` when it holds more than `MAX_REQUEST_BYTES` or breaks off. It counts the
 * bytes as they arrive, because a client can send a body with no `Content-Length`.
 */
async function cappedBody(request: Request): Promise<Blob | null> {
	const reader = request.body?.getReader();
	if (reader === undefined) {
		return null;
	}
	const chunks: Uint8Array<ArrayBuffer>[] = [];
	let size = 0;
	try {
		for (
			let part = await reader.read();
			!part.done;
			part = await reader.read()
		) {
			size += part.value.byteLength;
			if (size > MAX_REQUEST_BYTES) {
				await reader.cancel();
				return null;
			}
			// A body chunk holds an ArrayBuffer. The lib types also allow a SharedArrayBuffer, which a
			// Blob refuses.
			chunks.push(part.value as Uint8Array<ArrayBuffer>);
		}
	} catch {
		// The client dropped the connection during the upload.
		return null;
	}
	return new Blob(chunks);
}

async function readForm(body: Response) {
	try {
		const form = await body.formData();
		const report = parseFeedbackReport(JSON.parse(String(form.get("report"))));
		const files = report.captures.map((_, index) =>
			form.get(`capture-${index}`),
		);
		const markCaptures = new Set(report.marks.map((mark) => mark.capture));
		const screenshots: IssueScreenshot[] = [];
		for (const [index, file] of files.entries()) {
			const maxBytes = markCaptures.has(index)
				? MAX_MARK_CAPTURE_BYTES
				: MAX_SCREENSHOT_BYTES;
			if (
				!(file instanceof File) ||
				!SCREENSHOT_TYPES.includes(file.type) ||
				file.size > maxBytes
			) {
				return null;
			}
			screenshots.push({
				fileName: `capture-${index + 1}.${file.type.split("/")[1]}`,
				contentType: file.type,
				bytes: await file.arrayBuffer(),
			});
		}
		return { report, screenshots };
	} catch {
		// A broken form, broken JSON, or a report that breaks a rule of `parseFeedbackReport`.
		return null;
	}
}

function answer(outcome: FeedbackOutcome): Response {
	return Response.json({ outcome }, { status: STATUS[outcome] });
}
