import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import { debtLine } from "./debtLine";

/** The annual block of a file with the long-term part and the total of each fiscal year. */
function blockOf(lines: Record<string, (number | null)[]>) {
	const file = minimalCompanyFile();
	return parseCompanyFile({
		...file,
		financials: {
			...file.financials,
			annual: { ...file.financials.annual, lines },
		},
	}).financials.annual;
}

describe("debtLine", () => {
	it.each([
		{
			when: "both lines have a value for the latest year",
			part: [40, 50],
			total: [45, 55],
			expected: "Long-term debt",
		},
		{
			when: "the total ends before the long-term part",
			part: [40, 50],
			total: [45, null],
			expected: "Long-term debt",
		},
		{
			when: "the long-term part ends before the total",
			part: [40, null],
			total: [45, 55],
			expected: "Total long-term debt",
		},
		{
			when: "the long-term part has no value",
			part: [null, null],
			total: [45, null],
			expected: "Total long-term debt",
		},
		{
			when: "the latest total is zero and the long-term part is missing",
			part: [40, null],
			total: [45, 0],
			expected: "Total long-term debt",
		},
	])("should read $expected when $when", ({ part, total, expected }) => {
		const block = blockOf({
			LongTermDebt: part,
			LongTermDebtIncludingCurrentMaturities: total,
		});

		const expectedResult = expected;

		const result = debtLine(block).name;

		expect(result).toBe(expectedResult);
	});

	it("should read the long-term part when the file holds neither line", () => {
		const expectedResult = "LongTermDebt";

		const result = debtLine(blockOf({ Revenue: [1, 2] })).line;

		expect(result).toBe(expectedResult);
	});
});
