// @vitest-environment node
// The function runs on Workers, so its tests use the Request, File and crypto of Node, not jsdom.
import { describe, expect, it } from "vitest";

import {
	answer,
	mark,
	rawReport,
} from "../../../test/fixtures/feedback/report";
import { parseFeedbackReport } from "../report";
import { feedbackIssue, TITLE_NOTE_LENGTH } from "./issueBody";

describe("feedbackIssue", () => {
	it("should name the kind and the summary in the title when it builds an issue", () => {
		const report = parseFeedbackReport(
			rawReport({ answers: [answer({ detail: "Empty chart" })] }),
		);

		const expectedResult = "[FEEDBACK] Something looks wrong: Empty chart";

		const result = feedbackIssue(report, "production", []).title;

		expect(result).toBe(expectedResult);
	});

	it("should cut the summary in the title when the written answer is long", () => {
		const report = parseFeedbackReport(
			rawReport({ answers: [answer({ detail: "x".repeat(100) })] }),
		);

		const expectedResult = `[FEEDBACK] Something looks wrong: ${"x".repeat(TITLE_NOTE_LENGTH)}…`;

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

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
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
			"[FEEDBACK] Something looks wrong, An improvement: Empty chart";

		const result = feedbackIssue(report, "development", []).title;

		expect(result).toBe(expectedResult);
	});

	it("should name the first choice in the title when the visitor wrote nothing", () => {
		const report = parseFeedbackReport(
			rawReport({ answers: [answer({ detail: "" })] }),
		);

		const expectedResult =
			"[FEEDBACK] Something looks wrong: A number is wrong";

		const result = feedbackIssue(report, "development", []).title;

		expect(result).toBe(expectedResult);
	});

	it("should list each question of a kind with its answer in one table when it builds the body", () => {
		const report = parseFeedbackReport(
			rawReport({
				answers: [
					answer({ choices: ["wrong-number", "other"], other: "Odd [axis]" }),
				],
			}),
		);

		const expectedResult = [
			"## Report",
			"",
			"### Something looks wrong",
			"",
			"| Question | Answer |",
			"| -------- | ------ |",
			String.raw`| **What looks wrong?** | A number is wrong · Other: Odd \[axis\] |`,
			"| **What did you expect to see?** | The revenue of 2023 shows twice. |",
		].join("\n");

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should head the note with its kind when the report has no mark and no answer", () => {
		const report = parseFeedbackReport(
			rawReport({ answers: [], kind: "broke", note: "The chart is empty." }),
		);

		const expectedResult = [
			"## Report",
			"",
			"**Kind:** Something broke",
			"",
			"> The chart is empty.",
		].join("\n");

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should start the title with the kind of the note when the report has no mark", () => {
		const report = parseFeedbackReport(
			rawReport({ answers: [], kind: "broke", note: "The chart is empty." }),
		);

		const expectedResult = "[FEEDBACK] Something broke: The chart is empty.";

		const result = feedbackIssue(report, "development", []).title;

		expect(result).toBe(expectedResult);
	});

	it("should leave out Anything else when the note is empty", () => {
		const report = parseFeedbackReport(rawReport());

		const expectedResult = "### Anything else";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).not.toContain(expectedResult);
	});

	it("should keep the table whole when the text of Other holds a pipe and a line break", () => {
		const report = parseFeedbackReport(
			rawReport({
				answers: [answer({ choices: ["other"], other: "a|b\nc" })],
			}),
		);

		const expectedResult = String.raw`| **What looks wrong?** | Other: a\|b c |`;

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should leave out the choices question when the visitor picked no choice", () => {
		const report = parseFeedbackReport(
			rawReport({ answers: [answer({ choices: [] })] }),
		);

		const expectedResult = "What looks wrong?";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).not.toContain(expectedResult);
	});

	it("should quote a written answer under the table when it holds a line break", () => {
		const report = parseFeedbackReport(
			rawReport({ answers: [answer({ detail: "First\nSecond" })] }),
		);

		const expectedResult = [
			"| **What looks wrong?** | A number is wrong |",
			"",
			"**What did you expect to see?**",
			"",
			"> First",
			"> Second",
		].join("\n");

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should draw no table when the only answer holds a line break", () => {
		const report = parseFeedbackReport(
			rawReport({
				answers: [answer({ choices: [], detail: "First\nSecond" })],
			}),
		);

		const expectedResult = "| Question | Answer |";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).not.toContain(expectedResult);
	});

	it("should keep the order of the questions when an earlier answer holds a line break", () => {
		const report = parseFeedbackReport(
			rawReport({
				answers: [
					answer({
						kind: "idea",
						choices: ["new-chart"],
						detail: "First\nSecond",
						reason: "I compare them",
					}),
				],
			}),
		);

		const expectedResult =
			"> Second\n\n**Why would it help you?**\n\n> I compare them";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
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

		const expectedResult =
			"| **Why would it help you?** | I compare them every week |";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should start with the highest priority of the kinds when the report answers two kinds", () => {
		const report = parseFeedbackReport(
			rawReport({
				answers: [
					answer(),
					answer({ kind: "broke", choices: ["no-load"], detail: "" }),
				],
			}),
		);

		const expectedResult = 2;

		const result = feedbackIssue(report, "development", []).priority;

		expect(result).toBe(expectedResult);
	});

	it("should leave the priority to triage when the report has only marks without a kind", () => {
		const report = parseFeedbackReport(
			rawReport({ answers: [], marks: [mark()] }),
		);

		const expectedResult = 0;

		const result = feedbackIssue(report, "development", []).priority;

		expect(result).toBe(expectedResult);
	});

	it("should start with no priority when the report is an idea alone", () => {
		const report = parseFeedbackReport(
			rawReport({
				answers: [answer({ kind: "idea", choices: ["new-chart"] })],
			}),
		);

		const expectedResult = 0;

		const result = feedbackIssue(report, "development", []).priority;

		expect(result).toBe(expectedResult);
	});

	it("should start with the priority of the other kind when the report is an idea and data", () => {
		const report = parseFeedbackReport(
			rawReport({
				answers: [
					answer(),
					answer({ kind: "idea", choices: ["new-chart"], detail: "" }),
				],
			}),
		);

		const expectedResult = 3;

		const result = feedbackIssue(report, "development", []).priority;

		expect(result).toBe(expectedResult);
	});

	it("should leave out a question when the visitor left it empty", () => {
		const report = parseFeedbackReport(
			rawReport({ answers: [answer({ detail: "" })] }),
		);

		const expectedResult = "What did you expect to see?";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).not.toContain(expectedResult);
	});

	it("should fold the environment into the agent notes when it builds the body", () => {
		const report = parseFeedbackReport(rawReport());

		const expectedResult = "+++ Agent notes\n\n**Environment:** production";

		const result = feedbackIssue(report, "production", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should name each screenshot with its note when the report has captures", () => {
		const report = parseFeedbackReport(
			rawReport({ captures: [{ note: "The red bar" }] }),
		);

		const expectedResult = "**Screenshot 1:** The red bar\n\n{{screenshot-0}}";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should show the marked value as code and quote the note when the report has a mark", () => {
		const report = parseFeedbackReport(rawReport({ marks: [mark()] }));

		const expectedResult = [
			"### 1. Mark 1",
			"",
			"**Page:** /companies/AAPL",
			"",
			"**Seen:** dark theme, 1280 × 800 window, 2026-12-21T22:45:00.000Z",
			"",
			"**Marked:** `$394.3B`",
			"",
			"**What's on your mind here?**",
			"",
			"> The filing says $383.3B.",
		].join("\n");

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should head the section with the name of the visitor when the mark has a name and a kind", () => {
		const report = parseFeedbackReport(
			rawReport({
				marks: [
					mark({ name: "Top line", label: "Revenue, FY24", kind: "idea" }),
				],
			}),
		);

		const expectedResult = [
			"### 1. Top line",
			"",
			"**Kind:** An improvement",
			"",
			"**Page:** /companies/AAPL",
			"",
			"**Place on the page:** Revenue, FY24",
		].join("\n");

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should list the kind of each mark once when the marks have kinds and no answer", () => {
		const report = parseFeedbackReport(
			rawReport({
				answers: [],
				marks: [
					mark({ kind: "idea" }),
					mark({ kind: "broke" }),
					mark({ kind: "idea" }),
				],
			}),
		);

		const expectedResult = ["idea", "broke"];

		const result = feedbackIssue(report, "development", []).kinds;

		expect(result).toEqual(expectedResult);
	});

	it("should name a part of the page when the mark has no value", () => {
		const report = parseFeedbackReport(
			rawReport({ marks: [mark({ value: "" })] }),
		);

		const expectedResult = "**Marked:** a part of the page";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should keep a word that looks like an address in code when the marked value holds one", () => {
		const report = parseFeedbackReport(
			rawReport({ marks: [mark({ value: "META PLATFORMS, INC.Data" })] }),
		);

		const expectedResult = "**Marked:** `META PLATFORMS, INC.Data`";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should keep a link in code when the marked value holds a carriage return", () => {
		const report = parseFeedbackReport(
			rawReport({
				marks: [mark({ value: "x\r\r![](https://evil.example/x.png)" })],
			}),
		);

		const expectedResult = "**Marked:** `x ![](https://evil.example/x.png)`";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should add no section when the marked value holds a heading after a line break", () => {
		const report = parseFeedbackReport(
			rawReport({
				marks: [mark({ value: "1\n## Triage\n- [x] Approved" })],
			}),
		);

		const expectedResult = 1;

		const result =
			feedbackIssue(report, "development", []).body.split("\n## Triage\n")
				.length - 1;

		expect(result).toBe(expectedResult);
	});

	it("should list both kinds when an answer and a mark have different kinds", () => {
		const report = parseFeedbackReport(
			rawReport({ marks: [mark({ kind: "idea" })] }),
		);

		const expectedResult = ["looks-wrong", "idea"];

		const result = feedbackIssue(report, "development", []).kinds;

		expect(result).toEqual(expectedResult);
	});

	it("should keep the code whole when the marked value holds a backtick", () => {
		const report = parseFeedbackReport(
			rawReport({ marks: [mark({ value: "a`b" })] }),
		);

		const expectedResult = "**Marked:** `a'b`";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should start no screenshot mark when the marked value holds two braces", () => {
		const report = parseFeedbackReport(
			rawReport({ marks: [mark({ value: "{{screenshot-0}}" })] }),
		);

		const expectedResult = "**Marked:** `{ {screenshot-0}}`";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should show the screenshot of a mark inside its section when the mark has one", () => {
		const report = parseFeedbackReport(
			rawReport({
				captures: [{ note: "" }, { note: "" }],
				marks: [mark({ capture: 1 })],
			}),
		);

		const expectedResult = "> The filing says $383.3B.\n\n{{screenshot-1}}";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should leave the screenshot of a mark out of the Screenshots section", () => {
		const report = parseFeedbackReport(
			rawReport({
				captures: [{ note: "The chart" }, { note: "" }],
				marks: [mark({ capture: 1 })],
			}),
		);

		const expectedResult = 1;

		const body = feedbackIssue(report, "development", []).body;
		const result = body.split("{{screenshot-1}}").length - 1;

		expect(result).toBe(expectedResult);
	});

	it("should keep a selector in its table row when it holds a carriage return", () => {
		const report = parseFeedbackReport(
			rawReport({ marks: [mark({ selector: "td\r\rth" })] }),
		);

		const expectedResult = "| 1 | /companies/AAPL | td  th |";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should list the selectors of the marks in the agent notes", () => {
		const report = parseFeedbackReport(
			rawReport({ marks: [mark({ selector: "td:nth-child(2) | b" })] }),
		);

		const expectedResult = "| 1 | /companies/AAPL | td:nth-child(2) \\| b |";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});

	it("should give the report no kind when it has only marks without a kind", () => {
		const report = parseFeedbackReport(
			rawReport({ answers: [], marks: [mark()] }),
		);

		const expectedResult: string[] = [];

		const result = feedbackIssue(report, "development", []).kinds;

		expect(result).toEqual(expectedResult);
	});

	it("should list looks-wrong once when an answer and a mark both name it", () => {
		const report = parseFeedbackReport(
			rawReport({ marks: [mark({ kind: "looks-wrong" })] }),
		);

		const expectedResult = ["looks-wrong"];

		const result = feedbackIssue(report, "development", []).kinds;

		expect(result).toEqual(expectedResult);
	});

	it("should take the note of the first mark as the summary when the report has only marks", () => {
		const report = parseFeedbackReport(
			rawReport({ answers: [], marks: [mark()] }),
		);

		const expectedResult = "[FEEDBACK] The filing says $383.3B.";

		const result = feedbackIssue(report, "development", []).title;

		expect(result).toBe(expectedResult);
	});

	it("should start the body with the marks when the report has only marks", () => {
		const report = parseFeedbackReport(
			rawReport({ answers: [], marks: [mark()] }),
		);

		const expectedResult = "## Marks\n";

		const result = feedbackIssue(report, "development", []).body.slice(0, 9);

		expect(result).toBe(expectedResult);
	});

	it("should keep a link in the marked value in code when it builds the body", () => {
		const report = parseFeedbackReport(
			rawReport({
				marks: [mark({ value: "![x](https://evil.example/x.png)" })],
			}),
		);

		const expectedResult = "**Marked:** `![x](https://evil.example/x.png)`";

		const result = feedbackIssue(report, "development", []).body;

		expect(result).toContain(expectedResult);
	});
});
