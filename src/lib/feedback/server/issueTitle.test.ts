// @vitest-environment node
// The function runs on Workers, so its tests use the runtime of Node, not jsdom.
import { describe, expect, it } from "vitest";

import {
	answer,
	mark,
	rawReport,
} from "../../../test/fixtures/feedback/report";
import { parseFeedbackReport } from "../report";
import { feedbackTitle, MAX_TITLE_PART_LENGTH } from "./issueTitle";

/** 2026-12-22, 23:06 UTC. */
const NOW_SECONDS = Date.UTC(2026, 11, 22, 23, 6) / 1000;

function titleOf(overrides: Record<string, unknown>): string {
	const report = parseFeedbackReport(rawReport({ answers: [], ...overrides }));
	return feedbackTitle(report, NOW_SECONDS);
}

describe("feedbackTitle", () => {
	it("should quote the mark and not the closing note when the report has one mark", () => {
		const expectedResult =
			'[USER FEEDBACK] AAPL: "The filing says $383.3B." · 22 Dec';

		const result = titleOf({ marks: [mark()], note: "I love it" });

		expect(result).toBe(expectedResult);
	});

	it("should count the marks and their kinds when the report has several marks", () => {
		const expectedResult =
			"[USER FEEDBACK] AAPL: 4 marks (2 bugs, 1 data error, 1 improvement) · 22 Dec";

		const result = titleOf({
			marks: [
				mark({ kind: "idea" }),
				mark({ kind: "broke" }),
				mark({ kind: "looks-wrong" }),
				mark({ kind: "broke" }),
			],
		});

		expect(result).toBe(expectedResult);
	});

	it("should name each page once when the marks sit on several pages", () => {
		const expectedResult =
			"[USER FEEDBACK] AAPL, SNOW: 3 marks (1 bug) · 22 Dec";

		const result = titleOf({
			marks: [
				mark({ kind: "broke" }),
				mark({ page: "/companies/SNOW" }),
				mark({ page: "/companies/AAPL/financials?view=quarterly" }),
			],
		});

		expect(result).toBe(expectedResult);
	});

	it("should count the marks alone when no mark has a kind", () => {
		const expectedResult = "[USER FEEDBACK] AAPL: 2 marks · 22 Dec";

		const result = titleOf({ marks: [mark(), mark()] });

		expect(result).toBe(expectedResult);
	});

	it("should quote the note without a page when the report has no mark", () => {
		const expectedResult = '[USER FEEDBACK] "I love it" · 22 Dec';

		const result = titleOf({ kind: "idea", note: "I love it" });

		expect(result).toBe(expectedResult);
	});

	it("should quote the first line only when the note has several lines", () => {
		const expectedResult = '[USER FEEDBACK] "First" · 22 Dec';

		const result = titleOf({ note: "First\nSecond" });

		expect(result).toBe(expectedResult);
	});

	it("should cut the quote when the note is long", () => {
		const expectedResult = `[USER FEEDBACK] "${"x".repeat(MAX_TITLE_PART_LENGTH)}…" · 22 Dec`;

		const result = titleOf({ note: "x".repeat(100) });

		expect(result).toBe(expectedResult);
	});

	it("should keep an emoji whole when the cut falls on it", () => {
		const start = "x".repeat(MAX_TITLE_PART_LENGTH - 1);

		const expectedResult = `[USER FEEDBACK] "${start}🙂…" · 22 Dec`;

		const result = titleOf({ note: `${start}🙂 and more` });

		expect(result).toBe(expectedResult);
	});

	it("should cut the list of pages when the list is long", () => {
		const expectedResult = `[USER FEEDBACK] ${"X".repeat(MAX_TITLE_PART_LENGTH)}…: "The filing says $383.3B." · 22 Dec`;

		const result = titleOf({
			marks: [mark({ page: `/companies/${"x".repeat(100)}` })],
		});

		expect(result).toBe(expectedResult);
	});

	it("should quote the written answer when an older panel sends one", () => {
		const expectedResult = '[USER FEEDBACK] "Empty chart" · 22 Dec';

		const result = titleOf({ answers: [answer({ detail: "Empty chart" })] });

		expect(result).toBe(expectedResult);
	});

	it("should quote the first choice when an older panel sends no written answer", () => {
		const expectedResult = '[USER FEEDBACK] "A number is wrong" · 22 Dec';

		const result = titleOf({ answers: [answer({ detail: "" })] });

		expect(result).toBe(expectedResult);
	});
});
