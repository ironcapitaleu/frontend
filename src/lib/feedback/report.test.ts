import { describe, expect, it } from "vitest";

import { rawReport } from "../../test/fixtures/feedback/report";
import {
	InvalidFeedbackReport,
	MAX_CAPTURES,
	MAX_ENTRY_LENGTH,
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

	it("should refuse the report when the kind is unknown", () => {
		const expectedResult = "unknown-kind";

		const result = reasonOf(rawReport({ kind: "complaint" }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when the note holds only spaces", () => {
		const expectedResult = "empty-note";

		const result = reasonOf(rawReport({ note: "   " }));

		expect(result).toBe(expectedResult);
	});

	it("should refuse the report when the note is longer than the limit", () => {
		const expectedResult = "note-too-long";

		const result = reasonOf(
			rawReport({ note: "a".repeat(MAX_NOTE_LENGTH + 1) }),
		);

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
			"[InvalidFeedbackReport] The feedback report breaks a rule, Reason: 'empty-note'";

		const result = new InvalidFeedbackReport("empty-note").message;

		expect(result).toBe(expectedResult);
	});
});
