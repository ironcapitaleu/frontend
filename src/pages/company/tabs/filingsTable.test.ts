import { describe, expect, it } from "vitest";

import type { FiledReport } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { isoDate } from "../../../lib/company/sample/calendar";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import {
	edgarFilingIndexUrl,
	filingRows,
	formCounts,
	rowsOfForm,
} from "./filingsTable";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const alphabet = parseCompanyFile(goldCompanyFiles.GOOGL);

/** A 10-Q for Q1 FY2026 of a company with the CIK `0000000001`, the rest as given. */
function filingOf(overrides: Partial<FiledReport>): FiledReport {
	return {
		accessionNumber: "0000000001-26-000001",
		form: "10-Q",
		filedOn: isoDate("2026-02-01"),
		periodOfReport: isoDate("2025-12-31"),
		fiscalYear: 2026,
		fiscalPeriod: "Q1",
		...overrides,
	};
}

describe("edgarFilingIndexUrl", () => {
	it("should link to the filing index on SEC EDGAR when the filing is Apple's 10-K for FY2026", () => {
		const expectedResult =
			"https://www.sec.gov/Archives/edgar/data/320193/000032019326000026/0000320193-26-000026-index.htm";

		const result = filingRows(apple.company.cik, apple.filings).find(
			({ accessionNumber }) => accessionNumber === "0000320193-26-000026",
		)?.edgarUrl;

		expect(result).toBe(expectedResult);
	});

	it("should return null when the accession number is malformed", () => {
		const expectedResult = null;

		const result = edgarFilingIndexUrl("0000320193", "../../evil");

		expect(result).toBe(expectedResult);
	});

	it("should return null when the CIK is malformed", () => {
		const expectedResult = null;

		const result = edgarFilingIndexUrl("320193x", "0000320193-26-000026");

		expect(result).toBe(expectedResult);
	});
});

describe("filingRows", () => {
	it("should put Apple's 10-K for FY2026 first when the rows run newest first", () => {
		const expectedResult = {
			accessionNumber: "0000320193-26-000026",
			form: "10-K",
			fiscalPeriod: "FY2026",
			periodOfReport: "2026-09-26",
			filedOn: "2026-11-03",
			edgarUrl:
				"https://www.sec.gov/Archives/edgar/data/320193/000032019326000026/0000320193-26-000026-index.htm",
		};

		const [result] = filingRows(apple.company.cik, apple.filings);

		expect(result).toEqual(expectedResult);
	});

	it("should give one row to a filing when the file lists it twice", () => {
		const expectedResult = 45;

		const result = filingRows(alphabet.company.cik, alphabet.filings).length;

		expect(result).toBe(expectedResult);
	});

	it("should label a quarter with its fiscal year when the filing is a 10-Q", () => {
		const expectedResult = "Q1 FY2026";

		const [result] = filingRows("0000000001", [filingOf({})]);

		expect(result.fiscalPeriod).toBe(expectedResult);
	});

	it("should give no fiscal period when the file names no fiscal year", () => {
		const expectedResult = null;

		const [result] = filingRows("0000000001", [filingOf({ fiscalYear: null })]);

		expect(result.fiscalPeriod).toBe(expectedResult);
	});

	it("should give no fiscal period when the file names no fiscal period", () => {
		const expectedResult = null;

		const [result] = filingRows("0000000001", [
			filingOf({ fiscalPeriod: null }),
		]);

		expect(result.fiscalPeriod).toBe(expectedResult);
	});

	it("should order by accession number, newest first, when two filings share a filing date", () => {
		const expectedResult = ["0000000001-26-000002", "0000000001-26-000001"];

		const result = filingRows("0000000001", [
			filingOf({ accessionNumber: "0000000001-26-000001" }),
			filingOf({ accessionNumber: "0000000001-26-000002" }),
		]).map(({ accessionNumber }) => accessionNumber);

		expect(result).toEqual(expectedResult);
	});
});

describe("formCounts", () => {
	it("should count Apple's filings of each form in the order of the form names", () => {
		const expectedResult = [
			{ form: "10-K", count: 18 },
			{ form: "10-K/A", count: 1 },
			{ form: "10-Q", count: 52 },
		];

		const result = formCounts(filingRows(apple.company.cik, apple.filings));

		expect(result).toEqual(expectedResult);
	});
});

describe("rowsOfForm", () => {
	it("should keep only the 10-Ks, newest first, when the 10-K chip is selected", () => {
		const rows = filingRows("0000000001", [
			filingOf({ accessionNumber: "0000000001-25-000009", form: "10-K" }),
			filingOf({ accessionNumber: "0000000001-26-000003", form: "10-Q" }),
			filingOf({ accessionNumber: "0000000001-26-000004", form: "10-K" }),
		]);

		const expectedResult = ["0000000001-26-000004", "0000000001-25-000009"];

		const result = rowsOfForm(rows, "10-K").map(
			({ accessionNumber }) => accessionNumber,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep every row when no form is selected", () => {
		const rows = filingRows(apple.company.cik, apple.filings);

		const expectedResult = rows;

		const result = rowsOfForm(rows, null);

		expect(result).toEqual(expectedResult);
	});
});
