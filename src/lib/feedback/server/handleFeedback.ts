import { log } from "../../log/log";
import { MAX_CAPTURES, parseFeedbackReport } from "../report";
import { feedbackIssue } from "./issueBody";
import type {
	FeedbackEnvironment,
	HumanCheck,
	IssueScreenshot,
	IssueTracker,
	ReportLimiter,
} from "./ports";
import { visitorId } from "./visitorId";

/** The answer of the function. The panel picks its toast from it. */
export type FeedbackOutcome =
	| "filed"
	| "invalid"
	| "not-human"
	| "limited"
	| "failed";

/** The most bytes of one screenshot. */
export const MAX_SCREENSHOT_BYTES = 2 * 1024 * 1024;
/** The most bytes of one request: the screenshots, and room for the report. */
export const MAX_REQUEST_BYTES =
	MAX_CAPTURES * MAX_SCREENSHOT_BYTES + 256 * 1024;

const SCREENSHOT_TYPES = ["image/png", "image/jpeg", "image/webp"];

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
 * files `capture-0` to `capture-5`. The checks run from the cheapest to the most costly: the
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
	// A missing header gives 0 and a malformed one NaN. Both answer invalid, so the form is never
	// read without a known size.
	const length = Number(request.headers.get("Content-Length"));
	if (
		request.method !== "POST" ||
		!Number.isFinite(length) ||
		length <= 0 ||
		length > MAX_REQUEST_BYTES
	) {
		return "invalid";
	}
	const parsed = await readForm(request);
	if (parsed === null) {
		return "invalid";
	}
	const { report, screenshots } = parsed;
	const address = request.headers.get("CF-Connecting-IP") ?? "";
	if (!(await dependencies.humanCheck.verify(report.humanToken, address))) {
		return "not-human";
	}
	const visitor = await visitorId(address, dependencies.hashKey);
	if (!(await dependencies.limiter.allow(visitor, dependencies.nowSeconds()))) {
		return "limited";
	}
	try {
		await dependencies.issueTracker.fileIssue(
			feedbackIssue(report, dependencies.environment, screenshots),
		);
		return "filed";
	} catch (error) {
		log("error", "feedback_filing_failure", "A feedback report was not filed", {
			environment: dependencies.environment,
			error: error instanceof Error ? error.message : "unknown",
		});
		return "failed";
	}
}

async function readForm(request: Request) {
	try {
		const form = await request.formData();
		const report = parseFeedbackReport(JSON.parse(String(form.get("report"))));
		const files = report.captures.map((_, index) =>
			form.get(`capture-${index}`),
		);
		const screenshots: IssueScreenshot[] = [];
		for (const [index, file] of files.entries()) {
			if (
				!(file instanceof File) ||
				!SCREENSHOT_TYPES.includes(file.type) ||
				file.size > MAX_SCREENSHOT_BYTES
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
