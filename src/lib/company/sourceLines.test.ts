import { describe, expect, it } from "vitest";

import { type DrawnSource, sourceLines } from "./sourceLines";
import type { IsoDate } from "./types";

const ADDRESS = "arkadic.com/companies/AAPL/segments";

/** A report whose accession number is `number`. */
function report(number: string, form: string, filedOn: string) {
	return { accessionNumber: number, form, filedOn: filedOn as IsoDate };
}

/** A value that copies one filed amount of each of `filings`. */
function filed(...filings: string[]): DrawnSource {
	return { filings, isCalculated: false };
}

/** The first line for a chart that draws one value of each report. */
function sourceOf(...reports: ReturnType<typeof report>[]): string {
	const drawn = reports.map(({ accessionNumber }) => filed(accessionNumber));
	return sourceLines(drawn, reports, ADDRESS).source;
}

const annual2025 = report("a25", "10-K", "2025-10-31");
const annual2026 = report("a26", "10-K", "2026-11-03");
const quarterly = [
	report("q1", "10-Q", "2026-01-30"),
	report("q2", "10-Q", "2026-05-01"),
	report("q3", "10-Q", "2026-07-31"),
];

describe("sourceLines", () => {
	it("should count the reports and name their years when every value has a known filing", () => {
		const expectedResult = {
			source:
				"Source: 2 annual reports (10-K) filed with the SEC, 2025 to 2026",
			note: null,
			address: "Check each number: arkadic.com/companies/AAPL/segments",
		};

		const result = sourceLines(
			[filed("a25"), filed("a26")],
			[annual2026, annual2025],
			ADDRESS,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should count a report once when several values rest on it", () => {
		const expectedResult =
			"Source: 1 annual report (10-K) filed with the SEC in 2026";

		const result = sourceLines(
			[filed("a26"), filed("a26", "a26")],
			[annual2026, annual2025],
			ADDRESS,
		).source;

		expect(result).toBe(expectedResult);
	});

	it("should name one year when every report was filed in it", () => {
		const expectedResult =
			"Source: 3 quarterly reports (10-Q) filed with the SEC in 2026";

		const result = sourceOf(...quarterly);

		expect(result).toBe(expectedResult);
	});

	it("should count each form, most first, when the reports have two forms", () => {
		const expectedResult =
			"Source: 3 quarterly (10-Q) and 2 annual reports (10-K) filed with the SEC, 2025 to 2026";

		const result = sourceOf(annual2025, annual2026, ...quarterly);

		expect(result).toBe(expectedResult);
	});

	it("should name an amended report by its form when a value rests on one", () => {
		const expectedResult =
			"Source: 2 annual (10-K) and 1 amended annual report (10-K/A) filed with the SEC, 2025 to 2026";

		const result = sourceOf(
			annual2025,
			annual2026,
			report("a25a", "10-K/A", "2026-02-02"),
		);

		expect(result).toBe(expectedResult);
	});

	it("should list three forms with commas when the reports have three", () => {
		const expectedResult =
			"Source: 3 quarterly (10-Q), 1 annual (10-K), and 1 transition report (10-KT) filed with the SEC in 2026";

		const result = sourceOf(
			annual2026,
			...quarterly,
			report("t26", "10-KT", "2026-03-02"),
		);

		expect(result).toBe(expectedResult);
	});

	it.each([
		["20-F", "1 annual report (20-F)"],
		["40-F/A", "1 amended annual report (40-F/A)"],
		["6-K", "1 other report (6-K)"],
	])(
		"should name the form that the company filed when it is %s",
		(form, text) => {
			const expectedResult = `Source: ${text} filed with the SEC in 2026`;

			const result = sourceOf(report("f26", form, "2026-04-01"));

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		["has no known filing", { filings: null, isCalculated: false }],
		["names a filing that the company file does not list", filed("missing")],
	])("should claim no count and no check when a value %s", (_, unknown) => {
		const expectedResult = {
			source: "Source: SEC filings",
			note: null,
			address: ADDRESS,
		};

		const result = sourceLines([filed("a26"), unknown], [annual2026], ADDRESS);

		expect(result).toEqual(expectedResult);
	});

	it("should claim no count when the chart draws no value", () => {
		const expectedResult = "Source: SEC filings";

		const result = sourceLines([], [annual2026], ADDRESS).source;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["every value", [true, true], "the values"],
		["some values", [true, false], "some of the values"],
	])("should say so when we calculated %s", (_, calculated, text) => {
		const drawn = calculated.map((isCalculated) => ({
			filings: ["a26"],
			isCalculated,
		}));

		const expectedResult = `Arkadic calculated ${text} from the filings.`;

		const result = sourceLines(drawn, [annual2026], ADDRESS).note;

		expect(result).toBe(expectedResult);
	});

	it("should keep the note when a calculated value has no known filing", () => {
		const expectedResult = "Arkadic calculated the values from the filings.";

		const result = sourceLines(
			[{ filings: null, isCalculated: true }],
			[],
			ADDRESS,
		).note;

		expect(result).toBe(expectedResult);
	});
});
