import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { statementLayouts } from "../../../test/fixtures/company/gold-statement-layouts";
import { notReportedCompanyFile } from "../../../test/fixtures/company/not-reported-company-file";
import { notReportedLines } from "./notReported";

const file = parseCompanyFile(
	notReportedCompanyFile([
		"EarningsPerShareDiluted",
		"CashAndEquivalents",
		"EarningsPerShareBasic",
		"OperatingIncome",
	]),
);

describe("notReportedLines", () => {
	it("should name the operating income and the earnings per share in the order of the table when the card shows the income statement", () => {
		const expectedResult = {
			labels: ["Operating income", "Basic EPS", "Diluted EPS"],
			accessionNumber: "0000320193-26-000026",
		};

		const result = notReportedLines(
			file,
			statementLayouts.industrial,
			"income",
		);

		expect(result).toEqual(expectedResult);
	});

	it.each(["industrial", "bank"] as const)(
		"should name the cash once when the card shows the balance sheet of the template %s",
		(template) => {
			const expectedResult = {
				labels: ["Cash and equivalents"],
				accessionNumber: "0000320193-26-000026",
			};

			const result = notReportedLines(
				file,
				statementLayouts[template],
				"balance",
			);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should be null when no row of the statement has a proof", () => {
		const expectedResult = null;

		const result = notReportedLines(
			file,
			statementLayouts.industrial,
			"cashFlow",
		);

		expect(result).toBe(expectedResult);
	});

	it.each(["bank", "insurer"] as const)(
		"should leave out the operating income when the company is a %s, whose statement has no such row",
		(template) => {
			const expectedResult = ["Basic EPS", "Diluted EPS"];

			const result = notReportedLines(
				file,
				statementLayouts[template],
				"income",
			)?.labels;

			expect(result).toEqual(expectedResult);
		},
	);
});
