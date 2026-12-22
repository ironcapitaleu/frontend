import { describe, expect, it } from "vitest";

import { answer, mark, rawReport } from "../../test/fixtures/feedback/report";
import {
	InvalidFeedbackReport,
	MAX_CAPTURES,
	MAX_ENTRY_LENGTH,
	MAX_MARK_TEXT_LENGTH,
	MAX_MARKS,
	MAX_NOTE_LENGTH,
	parseFeedbackReport,
} from "./report";

function reasonOf(input: unknown): string {
	try {
		parseFeedbackReport(input);
		return "parsed";
	} catch (error) {
		return error instanceof InvalidFeedbackReport ? error.reason : "other";
	}
}

describe("parseFeedbackReport", () => {
	it("should trim the note when the note has spaces at its ends", () => {
		const input = rawReport({ note: "  The chart is empty.  " });

		const expectedResult = "The chart is empty.";

		const result = parseFeedbackReport(input).note;

		expect(result).toBe(expectedResult);
	});

	it("should keep the context when every value is a short string", () => {
		const input = rawReport({ context: { theme: "light" } });

		const expectedResult = { theme: "light" };

		const result = parseFeedbackReport(input).context;

		expect(result).toEqual(expectedResult);
	});

	it("should refuse the input when it is not an object", () => {
		const expectedResult = "not-an-object";

		const result = reasonOf(["looks-wrong"]);

		expect(result).toBe(expectedResult);
	});

	it("should keep an empty note when the visitor wrote nothing else", () => {
		const expectedResult = "";

		const result = parseFeedbackReport(rawReport({ note: "   " })).note;

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when it has no answer", () => {
		const expectedResult = "bad-answers";

		const result = reasonOf(rawReport({ answers: [] }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when the kind is unknown", () => {
		const expectedResult = "bad-answers";

		const result = reasonOf(
			rawReport({ answers: [answer({ kind: "complaint" })] }),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when it answers a kind twice", () => {
		const expectedResult = "bad-answers";

		const result = reasonOf(rawReport({ answers: [answer(), answer()] }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when a choice belongs to no question of the kind", () => {
		const expectedResult = "bad-answers";

		const result = reasonOf(
			rawReport({ answers: [answer({ choices: ["new-chart"] })] }),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when Other is picked without its text", () => {
		const expectedResult = "bad-answers";

		const result = reasonOf(
			rawReport({ answers: [answer({ choices: ["other"], other: " " })] }),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when it holds the text of Other without the choice", () => {
		const expectedResult = "bad-answers";

		const result = reasonOf(rawReport({ answers: [answer({ other: "Odd" })] }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when an answer has no choice and no written answer", () => {
		const expectedResult = "empty-answer";

		const result = reasonOf(
			rawReport({ answers: [answer({ choices: [], detail: "  " })] }),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when a kind with no second question holds a reason", () => {
		const expectedResult = "bad-answers";

		const result = reasonOf(
			rawReport({ answers: [answer({ reason: "Why" })] }),
		);

		expect(result).toBe(expectedResult);
	});

	it("should take an idea with only a reason when the visitor wrote only why", () => {
		const expectedResult = "Faster checks";

		const result = parseFeedbackReport(
			rawReport({
				answers: [
					answer({
						kind: "idea",
						choices: [],
						detail: "",
						reason: "Faster checks",
					}),
				],
			}),
		).answers[0]?.reason;

		expect(result).toBe(expectedResult);
	});

	it("should trim the written answer when it has spaces at its ends", () => {
		const expectedResult = "Twice";

		const result = parseFeedbackReport(
			rawReport({ answers: [answer({ detail: " Twice " })] }),
		).answers[0]?.detail;

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when the note is longer than the limit", () => {
		const expectedResult = "note-too-long";

		const result = reasonOf(
			rawReport({ note: "a".repeat(MAX_NOTE_LENGTH + 1) }),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when the note is not a text", () => {
		const expectedResult = "bad-note";

		const result = reasonOf(rawReport({ note: null }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when it has more captures than the limit", () => {
		const captures = Array.from({ length: MAX_CAPTURES + 1 }, () => ({
			note: "",
		}));

		const expectedResult = "bad-captures";

		const result = reasonOf(rawReport({ captures }));

		expect(result).toBe(expectedResult);
	});

	it("should accept more captures than the limit when marks point at the extra ones", () => {
		const captures = Array.from({ length: MAX_CAPTURES + 1 }, () => ({
			note: "",
		}));
		const marks = [mark({ capture: MAX_CAPTURES })];

		const expectedResult = MAX_CAPTURES + 1;

		const result = parseFeedbackReport(rawReport({ captures, marks })).captures
			.length;

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when it has more captures than the screenshots and marks can hold", () => {
		const captures = Array.from(
			{ length: MAX_CAPTURES + MAX_MARKS + 1 },
			() => ({
				note: "",
			}),
		);

		const expectedResult = "bad-captures";

		const result = reasonOf(rawReport({ captures }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when a capture has no note", () => {
		const expectedResult = "bad-captures";

		const result = reasonOf(rawReport({ captures: [{}] }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when a context value is not a string", () => {
		const expectedResult = "bad-context";

		const result = reasonOf(rawReport({ context: { zoom: 1.25 } }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when a context field name is longer than the limit", () => {
		const expectedResult = "bad-context";

		const result = reasonOf(
			rawReport({ context: { ["x".repeat(MAX_ENTRY_LENGTH + 1)]: "1" } }),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when a log line is longer than the limit", () => {
		const consoleErrors = ["e".repeat(MAX_ENTRY_LENGTH + 1)];

		const expectedResult = "bad-log";

		const result = reasonOf(rawReport({ consoleErrors }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when the human token is missing", () => {
		const expectedResult = "missing-human-token";

		const result = reasonOf(rawReport({ humanToken: "" }));

		expect(result).toBe(expectedResult);
	});

	it("should name the reason in the message when the report breaks a rule", () => {
		const expectedResult =
			"[InvalidFeedbackReport] The feedback report breaks a rule, Reason: 'empty-answer'";

		const result = new InvalidFeedbackReport("empty-answer").message;

		expect(result).toBe(expectedResult);
	});

	it("should keep the marks when the report has marks", () => {
		const expectedResult = [
			{
				page: "/companies/AAPL",
				seen: "dark theme, 1280 × 800 window, 2026-12-21T22:45:00.000Z",
				value: "$394.3B",
				selector: "[data-feedback-id='revenue-2023']",
				label: "",
				name: "",
				kind: null,
				note: "The filing says $383.3B.",
				capture: null,
			},
		];

		const result = parseFeedbackReport(rawReport({ marks: [mark()] })).marks;

		expect(result).toEqual(expectedResult);
	});

	it("should keep the name of a mark on one line when it holds a line break", () => {
		const expectedResult = "Revenue ## Triage";

		const result = parseFeedbackReport(
			rawReport({ marks: [mark({ name: " Revenue\n## Triage " })] }),
		).marks[0]?.name;

		expect(result).toBe(expectedResult);
	});

	it("should take a report with only a note when it has no answer and no mark", () => {
		const expectedResult = "The total is wrong.";

		const result = parseFeedbackReport(
			rawReport({ answers: [], note: "The total is wrong." }),
		).note;

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when the note holds only spaces and nothing else is filled in", () => {
		const expectedResult = "bad-answers";

		const result = reasonOf(rawReport({ answers: [], note: "  " }));

		expect(result).toBe(expectedResult);
	});

	it("should give the report no kind when it leaves out the field", () => {
		const expectedResult = null;

		const result = parseFeedbackReport(rawReport()).kind;

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when it has a kind it does not know", () => {
		const expectedResult = "bad-kind";

		const result = reasonOf(rawReport({ kind: "praise" }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when a mark has a kind it does not know", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(rawReport({ marks: [mark({ kind: "praise" })] }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when the name of a mark is longer than the limit", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(
			rawReport({
				marks: [mark({ name: "x".repeat(MAX_MARK_TEXT_LENGTH + 1) })],
			}),
		);

		expect(result).toBe(expectedResult);
	});

	it("should give the report no marks when it leaves out the field", () => {
		const expectedResult: unknown[] = [];

		const result = parseFeedbackReport(rawReport()).marks;

		expect(result).toEqual(expectedResult);
	});

	it("should accept a report without answers when it has marks", () => {
		const expectedResult = "parsed";

		const result = reasonOf(rawReport({ answers: [], marks: [mark()] }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse a report without answers when it has no marks", () => {
		const expectedResult = "bad-answers";

		const result = reasonOf(rawReport({ answers: [], marks: [] }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when a mark has no note", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(rawReport({ marks: [mark({ note: "  " })] }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when a mark names no path", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(
			rawReport({ marks: [mark({ page: "https://evil.example/" })] }),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when a mark has no selector", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(rawReport({ marks: [mark({ selector: "" })] }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when a mark points at a screenshot it does not have", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(
			rawReport({ captures: [{ note: "" }], marks: [mark({ capture: 1 })] }),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when two marks point at one screenshot", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(
			rawReport({
				captures: [{ note: "" }],
				marks: [mark({ capture: 0 }), mark({ capture: 0 })],
			}),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when it has more marks than the limit", () => {
		const marks = Array.from({ length: MAX_MARKS + 1 }, () => mark());

		const expectedResult = "bad-marks";

		const result = reasonOf(rawReport({ marks }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when the note of a mark is too long", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(
			rawReport({
				marks: [mark({ note: "x".repeat(MAX_MARK_TEXT_LENGTH + 1) })],
			}),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when a mark has no seen state", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(rawReport({ marks: [mark({ seen: undefined })] }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when the seen state of a mark holds a line break", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(
			rawReport({
				marks: [mark({ seen: "dark theme\n\n## Report" })],
			}),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when the page of a mark holds a line break", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(
			rawReport({ marks: [mark({ page: "/x\n## Triage" })] }),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when the page of a mark names another host", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(
			rawReport({ marks: [mark({ page: "//evil.example/" })] }),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when the page of a mark names another host after a backslash", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(
			rawReport({ marks: [mark({ page: "/\\evil.example/" })] }),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when the value of a mark is too long", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(
			rawReport({
				marks: [mark({ value: "x".repeat(MAX_MARK_TEXT_LENGTH + 1) })],
			}),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when the selector of a mark is too long", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(
			rawReport({
				marks: [mark({ selector: "x".repeat(MAX_MARK_TEXT_LENGTH + 1) })],
			}),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when a mark points at a negative screenshot", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(
			rawReport({ captures: [{ note: "" }], marks: [mark({ capture: -1 })] }),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when a mark points at a screenshot that is not a whole number", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(
			rawReport({
				captures: [{ note: "" }, { note: "" }],
				marks: [mark({ capture: 0.5 })],
			}),
		);

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when a mark leaves out its screenshot", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(
			rawReport({
				marks: [
					{
						page: "/",
						seen: "dark theme, 1280 × 800 window, 2026-12-21T22:45:00.000Z",
						value: "",
						selector: "main",
						note: "A chart.",
					},
				],
			}),
		);

		expect(result).toBe(expectedResult);
	});

	it("should turn each carriage return into a line feed when an answer holds one", () => {
		const expectedResult = "First\nSecond\nThird";

		const result = parseFeedbackReport(
			rawReport({ answers: [answer({ detail: "First\r\nSecond\rThird" })] }),
		).answers[0]?.detail;

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when its marks are not a list", () => {
		const expectedResult = "bad-marks";

		const result = reasonOf(rawReport({ marks: null }));

		expect(result).toBe(expectedResult);
	});
});
