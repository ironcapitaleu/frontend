import {
	FEEDBACK_OUTCOMES,
	type FeedbackOutcome,
	type FeedbackReport,
} from "./report";

/** The path of the Pages Function that files a report. */
export const FEEDBACK_ENDPOINT = "/api/feedback";

/**
 * Sends a feedback report and answers with its outcome. The panel depends on this port, so a test
 * or a story injects a fake from `src/test/fixtures/feedback/` and needs no network.
 */
export interface FeedbackSender {
	/**
	 * Sends the report. It never throws: a lost connection or a strange answer gives `failed`.
	 *
	 * @param report - The report.
	 * @param screenshots - One image per capture of the report, in the same order.
	 */
	send(
		report: FeedbackReport,
		screenshots: readonly Blob[],
	): Promise<FeedbackOutcome>;
}

/**
 * The real {@link FeedbackSender}. It posts the report as a multipart form to
 * {@link FEEDBACK_ENDPOINT}: the report in the part `report`, and each screenshot in the part
 * `capture-<index>`. It reads the outcome from the JSON answer.
 *
 * @param send - The `fetch` to post with. A test passes a fake one.
 */
export function fetchFeedbackSender(
	send: typeof fetch = (input, init) => fetch(input, init),
): FeedbackSender {
	return {
		async send(report, screenshots) {
			const form = new FormData();
			form.append("report", JSON.stringify(report));
			for (const [index, screenshot] of screenshots.entries()) {
				form.append(`capture-${index}`, screenshot);
			}
			try {
				const response = await send(FEEDBACK_ENDPOINT, {
					method: "POST",
					body: form,
				});
				return outcomeOf(await response.json());
			} catch {
				// The network failed, or the answer was not JSON.
				return "failed";
			}
		},
	};
}

function outcomeOf(answer: unknown): FeedbackOutcome {
	const outcome =
		typeof answer === "object" && answer !== null && "outcome" in answer
			? answer.outcome
			: null;
	return FEEDBACK_OUTCOMES.find((known) => known === outcome) ?? "failed";
}
