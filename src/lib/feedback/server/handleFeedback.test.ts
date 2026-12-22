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
import { mark, rawReport } from "../../../test/fixtures/feedback/report";
import {
	alwaysAllowingLimiter,
	alwaysRefusingLimiter,
} from "../../../test/fixtures/feedback/report-limiter";
import type { FeedbackDependencies } from "./handleFeedback";
import { MAX_MARK_CAPTURE_BYTES, MAX_SCREENSHOT_BYTES } from "../report";
import { handleFeedback, MAX_REQUEST_BYTES } from "./handleFeedback";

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
): Promise<Request> {
	const form = new FormData();
	form.append("report", JSON.stringify(report));
	for (const [index, file] of files.entries()) {
		form.append(`capture-${index}`, file);
	}
	return new Request("https://arkadic.dev/api/feedback", {
		method: "POST",
		body: form,
		headers: { "CF-Connecting-IP": "203.0.113.7" },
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

	it("should title the issue with the day it arrives when the report is filed", async () => {
		const tracker = recordingIssueTracker();

		const expectedResult =
			'[USER FEEDBACK] AAPL: "The filing says $383.3B." · 21 Dec';

		await handleFeedback(
			await feedbackRequest(rawReport({ marks: [mark()] })),
			dependencies({ issueTracker: tracker }),
		);
		const result = tracker.issues[0]?.title;

		expect(result).toBe(expectedResult);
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
				await feedbackRequest(rawReport({ answers: [] })),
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

	it("should answer invalid when the screenshot of a mark is larger than its limit", async () => {
		const large = new File(
			[new Uint8Array(MAX_MARK_CAPTURE_BYTES + 1)],
			"mark.webp",
			{ type: "image/webp" },
		);
		const report = rawReport({
			captures: [{ note: "" }],
			marks: [mark({ capture: 0 })],
		});

		const expectedResult = "invalid";

		const result = await outcomeOf(
			await handleFeedback(
				await feedbackRequest(report, [large]),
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

	it("should answer invalid when the body is larger than the limit", async () => {
		const form = new FormData();
		form.append("report", JSON.stringify(rawReport()));
		form.append("padding", "x".repeat(MAX_REQUEST_BYTES));
		// Encoded up front: Node's stream of a FormData body throws after a cancel.
		const encoded = new Response(form);
		const request = new Request("https://arkadic.dev/api/feedback", {
			method: "POST",
			body: await encoded.arrayBuffer(),
			headers: { "Content-Type": encoded.headers.get("Content-Type") ?? "" },
		});

		const expectedResult = "invalid";

		const result = await outcomeOf(
			await handleFeedback(request, dependencies()),
		);

		expect(result).toBe(expectedResult);
	});

	it("should answer invalid when the body breaks off during the read", async () => {
		let pulls = 0;
		const body = new ReadableStream<Uint8Array>({
			pull(controller) {
				pulls += 1;
				if (pulls === 1) {
					controller.enqueue(new Uint8Array([1, 2, 3]));
				} else {
					controller.error(new Error("connection reset"));
				}
			},
		});
		const request = new Request("https://arkadic.dev/api/feedback", {
			method: "POST",
			body,
			duplex: "half",
		} as RequestInit);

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
