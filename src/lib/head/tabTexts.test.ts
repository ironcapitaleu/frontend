import { describe, expect, it } from "vitest";

import { minimalCompanyFile } from "../../test/fixtures/company/minimal-company-file";
import {
	onlyDependentCompanies,
	onlyLargeCustomers,
	withLargeCustomers,
} from "../../test/fixtures/company/with-large-customers";
import type { CompanyFile } from "../company/companyFile";
import { parseCompanyFile } from "../company/parseCompanyFile";
import { tabTexts } from "./tabTexts";

const COMPANY = "EXAMPLE CORP (EXMP)";

type Split = readonly [
	axis: string,
	revenue: number | null,
	income: number | null,
];

/** A company with these annual lines and one entry per split. Without arguments, it reports nothing. */
function companyFile({
	lines = {},
	freeCashFlow = null,
	splits = [],
	forms = [],
}: {
	lines?: Readonly<Record<string, number>>;
	freeCashFlow?: number | null;
	splits?: readonly Split[];
	forms?: readonly string[];
} = {}): CompanyFile {
	const raw = minimalCompanyFile();
	const { annual } = raw.financials;
	const column = <T>(value: T) => forms.map(() => value);
	return parseCompanyFile({
		...raw,
		// Version 3 is the first one with products.
		schema_version: 3,
		financials: {
			...raw.financials,
			annual: {
				...annual,
				lines: Object.fromEntries(
					Object.entries(lines).map(([line, value]) => [line, [null, value]]),
				),
				metrics: { ...annual.metrics, free_cash_flow: [null, freeCashFlow] },
			},
		},
		segments: {
			...raw.segments,
			segments: splits.map(([axis, revenue, income]) => ({
				axis,
				member: `exmp:${axis}Member`,
				name: axis,
				parent_member: null,
				revenue: [null, revenue],
				operating_income: [null, income],
			})),
		},
		filings: {
			accession_number: forms.map((_, index) => `0000000001-26-00000${index}`),
			form: forms,
			filed: column("2026-03-01"),
			period_of_report: column(null),
			fiscal_year: column(2026),
			fiscal_period: column("FY"),
		},
	});
}

describe("tabTexts", () => {
	it("should name the large customers when the company reports no segment", () => {
		const expectedResult = {
			title: "Large Customers",
			description:
				"Large customers and their share of the revenue of EXAMPLE CORP (EXMP), from its filings with the SEC.",
		};

		const result = tabTexts("segments", COMPANY, onlyLargeCustomers());

		expect(result).toEqual(expectedResult);
	});

	it("should name the companies that name it when the company reports no segment and no customer", () => {
		const expectedResult = {
			title: "Companies That Rely on It",
			description:
				"The companies that name EXAMPLE CORP (EXMP) as a large customer in their filings with the SEC.",
		};

		const result = tabTexts("segments", COMPANY, onlyDependentCompanies());

		expect(result).toEqual(expectedResult);
	});

	it("should name the segments when the company also reports large customers", () => {
		const expectedResult = "Revenue by Segment";

		const result = tabTexts("segments", COMPANY, withLargeCustomers()).title;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["overview", "Financials and SEC Filings"],
		["financials", "Income Statement, Balance Sheet, and Cash Flow"],
		["segments", "Segments"],
		["shareholderReturns", "Shareholder Returns"],
		["capitalStructure", "Capital Structure"],
		["filings", "SEC Filings"],
	] as const)(
		"should name the tab %s in general words when the company reports none of its figures",
		(tab, title) => {
			const expectedResult = [title, title];

			const result = [null, companyFile()].map(
				(file) => tabTexts(tab, COMPANY, file).title,
			);

			expect(result).toEqual(expectedResult);
		},
	);

	it.each([
		[
			"revenue, profit, and free cash flow",
			{ lines: { Revenue: 9, NetIncome: 1 }, freeCashFlow: 2 },
			"Financials: Revenue, Profit, and Free Cash Flow",
		],
		[
			"revenue and profit alone",
			{ lines: { Revenue: 9, NetIncome: 1 } },
			"Financials: Revenue and Profit",
		],
		[
			"revenue and only losses",
			{ lines: { Revenue: 9, NetIncome: -1 } },
			"Financials: Revenue",
		],
		[
			"a loss and no revenue",
			{ lines: { NetIncome: -1 } },
			"Financials and SEC Filings",
		],
	])(
		"should name the figures of Overview when the company reports %s",
		(_, reported, expectedResult) => {
			const result = tabTexts("overview", COMPANY, companyFile(reported)).title;

			expect(result).toBe(expectedResult);
		},
	);

	it.each<[string, Split[], string]>([
		[
			"revenue and operating income by segment",
			[
				["business", 9, 1],
				["geographic", 9, null],
			],
			"Revenue and Operating Income by Segment",
		],
		[
			"operating income by segment alone",
			[["business", null, 1]],
			"Operating Income by Segment",
		],
		[
			"revenue by segment and by region",
			[
				["business", 9, null],
				["geographic", 9, null],
			],
			"Revenue by Segment and Region",
		],
		[
			"three splits of the revenue",
			[
				["business", 9, null],
				["geographic", 9, null],
				["product", 9, null],
			],
			"Revenue by Segment and Region",
		],
		["revenue by product", [["product", 9, null]], "Revenue by Product"],
	])(
		"should name the splits of Segments when the company reports %s",
		(_, splits, expectedResult) => {
			const result = tabTexts(
				"segments",
				COMPANY,
				companyFile({ splits }),
			).title;

			expect(result).toBe(expectedResult);
		},
	);

	it("should name every split in the description when the company reports several", () => {
		const file = companyFile({
			splits: [
				["business", 9, 1],
				["geographic", 9, null],
				["product", 9, null],
			],
		});

		const expectedResult =
			"Segment financials of EXAMPLE CORP (EXMP) from its filings with the SEC: revenue by segment, region, and product, and operating income by segment.";

		const result = tabTexts("segments", COMPANY, file).description;

		expect(result).toBe(expectedResult);
	});

	it.each([
		[
			"dividends and buybacks",
			{ DividendsPaid: 1, ShareRepurchases: 1 },
			"Dividend and Buyback History",
		],
		["dividends alone", { DividendsPaid: 1 }, "Dividend History"],
		[
			"buybacks and a dividend of zero",
			{ DividendsPaid: 0, ShareRepurchases: 1 },
			"Buyback History",
		],
	])(
		"should name what the company returns when it reports %s",
		(_, lines, expectedResult) => {
			const result = tabTexts(
				"shareholderReturns",
				COMPANY,
				companyFile({ lines }),
			).title;

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		[
			"its long-term debt with the part due within a year",
			{ LongTermDebtIncludingCurrentMaturities: 5, LongTermDebt: 4 },
			"Total Long-Term Debt and Capital Structure",
		],
		[
			"only the part due after a year",
			{ LongTermDebt: 4 },
			"Long-Term Debt and Capital Structure",
		],
	])(
		"should name the debt when the company reports %s",
		(_, lines, expectedResult) => {
			const result = tabTexts(
				"capitalStructure",
				COMPANY,
				companyFile({ lines }),
			).title;

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		[["10-Q", "10-K"], "SEC Filings: 10-K and 10-Q"],
		[["10-Q"], "SEC Filings: 10-Q"],
		[["20-F", "20-F/A"], "SEC Filings: 20-F"],
		[["40-F"], "SEC Filings: 40-F"],
	])(
		"should name the forms of the filings when the company files %s",
		(forms, expectedResult) => {
			const result = tabTexts("filings", COMPANY, companyFile({ forms })).title;

			expect(result).toBe(expectedResult);
		},
	);
});
