import { describe, expect, it } from "vitest";

import { rawReport } from "../../test/fixtures/feedback/report";
import { FEEDBACK_ENDPOINT, fetchFeedbackSender } from "./feedbackSender";
import { type FeedbackReport, parseFeedbackReport } from "./report";

const REPORT: FeedbackReport = parseFeedbackReport(rawReport());

/** A fake `fetch` that answers with `answer` and keeps each request. */
function fakeFetch(answer: () => Response) {
	const requests: { url: string; init: RequestInit | undefined }[] = [];
	const send: typeof fetch = async (url, init) => {
		requests.push({ url: String(url), init });
		return answer();
	};
	return { requests, send };
}

describe("fetchFeedbackSender", () => {
	it("should answer the outcome of the function when the function files the report", async () => {
		const { send } = fakeFetch(() =>
			Response.json({ outcome: "filed" }, { status: 201 }),
		);

		const expectedResult = "filed";

		const result = await fetchFeedbackSender(send).send(REPORT, []);

		expect(result).toBe(expectedResult);
	});

	it("should answer the limit when the function answers 429", async () => {
		const { send } = fakeFetch(() =>
			Response.json({ outcome: "limited" }, { status: 429 }),
		);

		const expectedResult = "limited";

		const result = await fetchFeedbackSender(send).send(REPORT, []);

		expect(result).toBe(expectedResult);
	});

	it("should answer failed when the network fails", async () => {
		const send: typeof fetch = async () => {
			throw new TypeError("Failed to fetch");
		};

		const expectedResult = "failed";

		const result = await fetchFeedbackSender(send).send(REPORT, []);

		expect(result).toBe(expectedResult);
	});

	it("should answer failed when the answer is not JSON", async () => {
		const { send } = fakeFetch(
			() => new Response("<html>Bad gateway</html>", { status: 502 }),
		);

		const expectedResult = "failed";

		const result = await fetchFeedbackSender(send).send(REPORT, []);

		expect(result).toBe(expectedResult);
	});

	it("should answer failed when the answer names an unknown outcome", async () => {
		const { send } = fakeFetch(() => Response.json({ outcome: "queued" }));

		const expectedResult = "failed";

		const result = await fetchFeedbackSender(send).send(REPORT, []);

		expect(result).toBe(expectedResult);
	});

	it("should post the report as the part report when it sends", async () => {
		const { requests, send } = fakeFetch(() =>
			Response.json({ outcome: "filed" }),
		);

		const expectedResult = {
			url: FEEDBACK_ENDPOINT,
			method: "POST",
			report: REPORT,
		};

		await fetchFeedbackSender(send).send(REPORT, []);
		const [request] = requests;
		const form = request?.init?.body as FormData;
		const result = {
			url: request?.url,
			method: request?.init?.method,
			report: JSON.parse(String(form.get("report"))),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should post each screenshot as a capture part when the report has screenshots", async () => {
		const { requests, send } = fakeFetch(() =>
			Response.json({ outcome: "filed" }),
		);
		const first = new Blob(["first"], { type: "image/png" });
		const second = new Blob(["second"], { type: "image/webp" });

		const expectedResult = ["image/png", "image/webp"];

		await fetchFeedbackSender(send).send(REPORT, [first, second]);
		const form = requests[0]?.init?.body as FormData;
		const result = ["capture-0", "capture-1"].map(
			(name) => (form.get(name) as Blob | null)?.type,
		);

		expect(result).toEqual(expectedResult);
	});
});
