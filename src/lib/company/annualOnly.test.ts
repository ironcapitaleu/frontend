import { describe, expect, it } from "vitest";

import { annualOnlyCompanyFile } from "../../test/fixtures/company/annual-only-company-file";
import {
	minimalCompanyFile,
	minimalMetrics,
} from "../../test/fixtures/company/minimal-company-file";
import { annualOnlyNote, isAnnualOnly } from "./annualOnly";
import { parseCompanyFile } from "./parseCompanyFile";

/** A block with `count` periods. */
function block(count: number) {
	return {
		periods: parseCompanyFile(
			minimalCompanyFile(),
		).financials.annual.periods.slice(0, count),
	};
}

describe("isAnnualOnly", () => {
	it.each([
		["has years and no quarters", 2, 0, true],
		["has years and quarters", 2, 2, false],
		["has quarters and no years", 0, 2, false],
		["has no period", 0, 0, false],
	])(
		"should tell whether the page is annual only when a company %s",
		(_, years, quarters, expectedResult) => {
			const result = isAnnualOnly({
				annual: block(years),
				quarterly: block(quarters),
			});

			expect(result).toBe(expectedResult);
		},
	);
});

describe("annualOnlyNote", () => {
	it("should say that the company files no quarterly reports when it lists only 20-F filings", () => {
		const file = parseCompanyFile(annualOnlyCompanyFile("EUR"));

		const expectedResult =
			"Annual figures only. This company files no quarterly reports in a form that we can read.";

		const result = annualOnlyNote(file);

		expect(result).toBe(expectedResult);
	});

	it("should not say that the company files no quarterly reports when it lists a 10-Q", () => {
		const json = minimalCompanyFile();
		json.financials.quarterly = {
			period_ends: [],
			lines: { Revenue: [] },
			derived: { Revenue: [] },
			metrics: minimalMetrics(0),
		};
		json.filings.form = ["10-Q"];
		const file = parseCompanyFile(json);

		const expectedResult =
			"Annual figures only. We found no quarterly figures in the reports of this company.";

		const result = annualOnlyNote(file);

		expect(result).toBe(expectedResult);
	});

	it("should return null when the company has quarters", () => {
		const file = parseCompanyFile(minimalCompanyFile());

		const expectedResult = null;

		const result = annualOnlyNote(file);

		expect(result).toBe(expectedResult);
	});
});
