import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "@/lib/company/parseCompanyFile";
import { goldCompanyFiles } from "@/test/fixtures/company/gold-company-files";
import {
	minimalCompanyFile,
	minimalMetrics,
} from "@/test/fixtures/company/minimal-company-file";
import { lastYearOf } from "./CompanySummary.logic";

/** The figures of `file` as pairs of a name and a value. */
function figuresOf(file: unknown) {
	return lastYearOf(parseCompanyFile(file))?.figures.map(({ name, value }) => [
		name,
		value,
	]);
}

describe("lastYearOf", () => {
	it("should give the four figures when the last fiscal year has them all", () => {
		const expectedResult = [
			["Revenue", "$478.8B"],
			["Net income", "$132.2B"],
			["Net margin", "27.6%"],
			["Free cash flow", "$136.1B"],
		];

		const result = figuresOf(goldCompanyFiles.AAPL);

		expect(result).toEqual(expectedResult);
	});

	it("should leave a figure out when the last fiscal year has no value for it", () => {
		const expectedResult = [
			["Net margin", "31.0%"],
			["Free cash flow", "$6.0"],
		];

		const result = figuresOf(minimalCompanyFile());

		expect(result).toEqual(expectedResult);
	});

	it("should write the symbol of the currency when the company reports in euros", () => {
		const file = minimalCompanyFile();
		file.company.currency = "EUR";

		const expectedResult = ["Free cash flow", "€6.0"];

		const result = figuresOf(file)?.at(-1);

		expect(result).toEqual(expectedResult);
	});

	it("should name the last fiscal year when the file holds more than one", () => {
		const expectedResult = "2026-01-25";

		const result = lastYearOf(parseCompanyFile(minimalCompanyFile()))?.period
			.endsOn;

		expect(result).toBe(expectedResult);
	});

	it("should return null when the last fiscal year has no figure", () => {
		const file = minimalCompanyFile();
		file.financials.annual.metrics = minimalMetrics(2);

		const expectedResult = null;

		const result = lastYearOf(parseCompanyFile(file));

		expect(result).toBe(expectedResult);
	});
});
