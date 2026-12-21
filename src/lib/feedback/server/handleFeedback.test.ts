// @vitest-environment node
// The function runs on Workers, so its tests use the Request, File and crypto of Node, not jsdom.
import { afterEach, describe, expect, it, vi } from "vitest";

import {
	alwaysBotCheck,
	alwaysHumanCheck,
} from "../../../test/fixtures/feedback/human-check";
import {
	alwaysFailingIssueTracker,
	recordingIssueTracker,
} from "../../../test/fixtures/feedback/issue-tracker";
import { rawReport } from "../../../test/fixtures/feedback/report";
import {
	alwaysAllowingLimiter,
	alwaysRefusingLimiter,
} from "../../../test/fixtures/feedback/report-limiter";
import type { FeedbackDependencies } from "./handleFeedback";
import {
	handleFeedback,
	MAX_REQUEST_BYTES,
	MAX_SCREENSHOT_BYTES,
} from "./handleFeedback";

function dependencies(
	overrides: Partial<FeedbackDependencies> = {},
): FeedbackDependencies {
	return {
		issueTracker: recordingIssueTracker(),
		humanCheck: alwaysHumanCheck,
		limiter: alwaysAllowingLimiter,
		environment: "development",
		hashKey: "key",
		nowSeconds: () => 1_797_854_400,
		...overrides,
	};
}

async function feedbackRequest(
	report: Record<string, unknown>,
	files: readonly File[] = [],
	headers: Readonly<Record<string, string>> = {},
): Promise<Request> {
	const form = new FormData();
	form.append("report", JSON.stringify(report));
	for (const [index, file] of files.entries()) {
		form.append(`capture-${index}`, file);
	}
	// Node leaves out the Content-Length of a form body, which a browser sends.
	const encoded = new Request("https://arkadic.dev/api/feedback", {
		method: "POST",
		body: form,
	});
	const body = await encoded.arrayBuffer();
	return new Request("https://arkadic.dev/api/feedback", {
		method: "POST",
		body,
		headers: {
			"Content-Type": encoded.headers.get("Content-Type") ?? "",
			"Content-Length": String(body.byteLength),
			"CF-Connecting-IP": "203.0.113.7",
			...headers,
		},
	});
}

async function outcomeOf(response: Response): Promise<string> {
	return ((await response.json()) as { outcome: string }).outcome;
}

const ONE_CAPTURE = rawReport({ captures: [{ note: "Here" }] });

describe("handleFeedback", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("should answer 201 when the report is filed", async () => {
		const expectedResult = 201;

		const result = (
			await handleFeedback(await feedbackRequest(rawReport()), dependencies())
		).status;

		expect(result).toBe(expectedResult);
	});

	it("should file the screenshot with the issue when the report has a capture", async () => {
		const tracker = recordingIssueTracker();
		const png = new File([new Uint8Array(8)], "shot.png", {
			type: "image/png",
		});

		const expectedResult = "capture-1.png";

		await handleFeedback(
			await feedbackRequest(ONE_CAPTURE, [png]),
			dependencies({ issueTracker: tracker }),
		);
		const result = tracker.issues[0]?.screenshots[0]?.fileName;

		expect(result).toBe(expectedResult);
	});

	it("should answer invalid when the report breaks a rule", async () => {
		const expectedResult = "invalid";

		const result = await outcomeOf(
			await handleFeedback(
				await feedbackRequest(rawReport({ note: "" })),
				dependencies(),
			),
		);

		expect(result).toBe(expectedResult);
	});

	it("should answer invalid when a capture has no file", async () => {
		const expectedResult = "invalid";

		const result = await outcomeOf(
			await handleFeedback(await feedbackRequest(ONE_CAPTURE), dependencies()),
		);

		expect(result).toBe(expectedResult);
	});

	it("should answer invalid when a screenshot is not an image", async () => {
		const text = new File(["<svg/>"], "shot.svg", { type: "image/svg+xml" });

		const expectedResult = "invalid";

		const result = await outcomeOf(
			await handleFeedback(
				await feedbackRequest(ONE_CAPTURE, [text]),
				dependencies(),
			),
		);

		expect(result).toBe(expectedResult);
	});

	it("should answer invalid when a screenshot is larger than the limit", async () => {
		const large = new File(
			[new Uint8Array(MAX_SCREENSHOT_BYTES + 1)],
			"shot.png",
			{
				type: "image/png",
			},
		);

		const expectedResult = "invalid";

		const result = await outcomeOf(
			await handleFeedback(
				await feedbackRequest(ONE_CAPTURE, [large]),
				dependencies(),
			),
		);

		expect(result).toBe(expectedResult);
	});

	it("should answer 403 when the human check fails", async () => {
		const expectedResult = 403;

		const result = (
			await handleFeedback(
				await feedbackRequest(rawReport()),
				dependencies({ humanCheck: alwaysBotCheck }),
			)
		).status;

		expect(result).toBe(expectedResult);
	});

	it("should answer 429 when the limiter refuses the visitor", async () => {
		const expectedResult = 429;

		const result = (
			await handleFeedback(
				await feedbackRequest(rawReport()),
				dependencies({ limiter: alwaysRefusingLimiter }),
			)
		).status;

		expect(result).toBe(expectedResult);
	});

	it("should answer 502 when the issue tracker fails", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});

		const expectedResult = 502;

		const result = (
			await handleFeedback(
				await feedbackRequest(rawReport()),
				dependencies({ issueTracker: alwaysFailingIssueTracker }),
			)
		).status;

		expect(result).toBe(expectedResult);
	});

	it("should log the failure when the issue tracker fails", async () => {
		const error = vi.spyOn(console, "error").mockImplementation(() => {});

		const expectedResult = "feedback_filing_failure";

		await handleFeedback(
			await feedbackRequest(rawReport()),
			dependencies({ issueTracker: alwaysFailingIssueTracker }),
		);
		const result = JSON.parse(String(error.mock.calls[0]?.[0])).event;

		expect(result).toBe(expectedResult);
	});

	it("should answer invalid when the method is not POST", async () => {
		const request = new Request("https://arkadic.dev/api/feedback");

		const expectedResult = "invalid";

		const result = await outcomeOf(
			await handleFeedback(request, dependencies()),
		);

		expect(result).toBe(expectedResult);
	});

	it("should file the report when the request has no Content-Length", async () => {
		const valid = await feedbackRequest(rawReport());
		const headers = new Headers(valid.headers);
		headers.delete("Content-Length");
		const request = new Request(valid.url, {
			method: "POST",
			body: await valid.arrayBuffer(),
			headers,
		});

		const expectedResult = 201;

		const result = (await handleFeedback(request, dependencies())).status;

		expect(result).toBe(expectedResult);
	});

	it("should answer invalid when the body is larger than the limit", async () => {
		const form = new FormData();
		form.append("report", JSON.stringify(rawReport()));
		form.append("padding", "x".repeat(MAX_REQUEST_BYTES));
		const request = new Request("https://arkadic.dev/api/feedback", {
			method: "POST",
			body: form,
		});

		const expectedResult = "invalid";

		const result = await outcomeOf(
			await handleFeedback(request, dependencies()),
		);

		expect(result).toBe(expectedResult);
	});

	it("should answer 403 when the human check fails and the limiter refuses", async () => {
		const expectedResult = 403;

		const result = (
			await handleFeedback(
				await feedbackRequest(rawReport()),
				dependencies({
					humanCheck: alwaysBotCheck,
					limiter: alwaysRefusingLimiter,
				}),
			)
		).status;

		expect(result).toBe(expectedResult);
	});
});
