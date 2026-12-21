// @vitest-environment node
// The function runs on Workers, so its tests use the Request, File and crypto of Node, not jsdom.
import { describe, expect, it } from "vitest";

import { answer, rawReport } from "../../../test/fixtures/feedback/report";
import { parseFeedbackReport } from "../report";
import { feedbackIssue, TITLE_NOTE_LENGTH } from "./issueBody";

describe("feedbackIssue", () => {
	it("should name the environment and the kind in the title when it builds an issue", () => {
		const report = parseFeedbackReport(
			rawReport({ answers: [answer({ detail: "Empty chart" })] }),
		);

		const expectedResult = "[production] Something looks wrong: Empty chart";

		const result = feedbackIssue(report, "production", []).title;

		expect(result).toBe(expectedResult);
	});

	it("should cut the summary in the title when the written answer is long", () => {
		const report = parseFeedbackReport(
			rawReport({ answers: [answer({ detail: "x".repeat(100) })] }),
		);

		const expectedResult = `[development] Something looks wrong: ${"x".repeat(TITLE_NOTE_LENGTH)}…`;

		const result = feedbackIssue(report, "development", []).title;

		expect(result).toBe(expectedResult);
	});

	it("should mark the place of each screenshot when the report has captures", () => {
		const report = parseFeedbackReport(
			rawReport({ captures: [{ note: "Here" }, { note: "" }] }),
		);

		const expectedResult = true;

		const body = feedbackIssue(report, "development", []).body;
		const result =
			body.includes("{{screenshot-0}}") && body.includes("{{screenshot-1}}");

		expect(result).toBe(expectedResult);
	});

	it("should escape a pipe when a context value holds one", () => {
		const report = parseFeedbackReport(
			rawReport({ context: { filter: "a|b" } }),
		);

		const expectedResult = "| filter | a\\|b |";

		const result = feedbackIssue(report, "development", [])
			.body.split("\n")
			.at(-1);

		expect(result).toBe(expectedResult);
	});

	it("should list the console errors in a code block when there are some", () => {
		const report = parseFeedbackReport(
			rawReport({ consoleErrors: ["TypeError: `x` is undefined"] }),
		);

		const expectedResult =
			"### Console errors\n\n```\nTypeError: 'x' is undefined\n```";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should leave out the log sections when the logs are empty", () => {
		const report = parseFeedbackReport(rawReport());

		const expectedResult = "Failed requests";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).not.toContain(expectedResult);
	});

	it("should keep a single screenshot mark when the note holds the mark", () => {
		const report = parseFeedbackReport(
			rawReport({
				note: "Broken, see {{screenshot-0}}",
				captures: [{ note: "{{screenshot-0}}" }],
				context: { "{{screenshot-0}}": "{{screenshot-0}}" },
				consoleErrors: ["{{screenshot-0}}"],
			}),
		);

		const expectedResult = 1;

		const result =
			feedbackIssue(report, "development", []).body.split("{{screenshot-0}}")
				.length - 1;

		expect(result).toBe(expectedResult);
	});

	it("should escape the link and image syntax when the note holds Markdown", () => {
		const report = parseFeedbackReport(
			rawReport({
				note: "![](https://a.example/p.png) [Docs](https://a.example)",
			}),
		);

		const expectedResult = String.raw`> !\[\](https://a.example/p.png) \[Docs\](https://a.example)`;

		const result = feedbackIssue(report, "development", [])
			.body.split("\n")
			.find((line) => line.startsWith("> !"));

		expect(result).toBe(expectedResult);
	});

	it("should name every picked kind in the title when the report answers two kinds", () => {
		const report = parseFeedbackReport(
			rawReport({
				answers: [
					answer({ detail: "Empty chart" }),
					answer({ kind: "idea", choices: ["new-chart"], detail: "" }),
				],
			}),
		);

		const expectedResult =
			"[development] Something looks wrong, An idea: Empty chart";

		const result = feedbackIssue(report, "development", []).title;

		expect(result).toBe(expectedResult);
	});

	it("should name the first choice in the title when the visitor wrote nothing", () => {
		const report = parseFeedbackReport(
			rawReport({ answers: [answer({ detail: "" })] }),
		);

		const expectedResult =
			"[development] Something looks wrong: A number is wrong";

		const result = feedbackIssue(report, "development", []).title;

		expect(result).toBe(expectedResult);
	});

	it("should list each question with its answers when it builds the body", () => {
		const report = parseFeedbackReport(
			rawReport({
				answers: [
					answer({ choices: ["wrong-number", "other"], other: "Odd [axis]" }),
				],
			}),
		);

		const expectedResult = [
			"### Something looks wrong",
			"",
			"**What looks wrong?**",
			"",
			"- A number is wrong",
			String.raw`- Other: Odd \[axis\]`,
			"",
			"**What did you expect to see?**",
			"",
			"> The revenue of 2023 shows twice.",
		].join("\n");

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should leave out Anything else when the note is empty", () => {
		const report = parseFeedbackReport(rawReport());

		const expectedResult = "### Anything else";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).not.toContain(expectedResult);
	});

	it("should ask why under an idea when it builds the body", () => {
		const report = parseFeedbackReport(
			rawReport({
				answers: [
					answer({
						kind: "idea",
						choices: ["new-chart"],
						detail: "Margins of five companies on one chart",
						reason: "I compare them every week",
					}),
				],
			}),
		);

		const expectedResult = [
			"**Why would it help you?**",
			"",
			"> I compare them every week",
		].join("\n");

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});
});
