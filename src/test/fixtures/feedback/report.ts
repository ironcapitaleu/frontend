/** A report as the panel sends it, before `parseFeedbackReport` checks it. */
export function rawReport(
	overrides: Record<string, unknown> = {},
): Record<string, unknown> {
	return {
		answers: [answer()],
		note: "",
		captures: [],
		context: { theme: "dark", url: "https://arkadic.dev/companies/AAPL" },
		consoleErrors: [],
		failedRequests: [],
		humanToken: "fake-captcha-token",
		...overrides,
	};
}

/** One answer of a report, before `parseFeedbackReport` checks it. */
export function answer(
	overrides: Record<string, unknown> = {},
): Record<string, unknown> {
	return {
		kind: "looks-wrong",
		choices: ["wrong-number"],
		other: "",
		detail: "The revenue of 2023 shows twice.",
		reason: "",
		...overrides,
	};
}

/** One mark of a report, before `parseFeedbackReport` checks it. */
export function mark(
	overrides: Record<string, unknown> = {},
): Record<string, unknown> {
	return {
		page: "/companies/AAPL",
		seen: "dark theme, 1280 × 800 window, 2026-12-21T22:45:00.000Z",
		value: "$394.3B",
		selector: "[data-feedback-id='revenue-2023']",
		note: "The filing says $383.3B.",
		capture: null,
		...overrides,
	};
}
