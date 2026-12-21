/** A report as the panel sends it, before `parseFeedbackReport` checks it. */
export function rawReport(
	overrides: Record<string, unknown> = {},
): Record<string, unknown> {
	return {
		kind: "looks-wrong",
		note: "The revenue of 2023 shows twice.",
		captures: [],
		context: { theme: "dark", url: "https://arkadic.dev/companies/AAPL" },
		consoleErrors: [],
		failedRequests: [],
		humanToken: "fake-captcha-token",
		...overrides,
	};
}
