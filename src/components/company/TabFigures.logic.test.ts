import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "@/lib/company/parseCompanyFile";
import type { TabKey } from "@/lib/company/types";
import { appleWithProducts } from "@/test/fixtures/company/apple-with-products";
import { goldCompanyFiles } from "@/test/fixtures/company/gold-company-files";
import { minimalCompanyFile } from "@/test/fixtures/company/minimal-company-file";
import {
	manyDependentCompanies,
	onlyDependentCompanies,
	onlyLargeCustomers,
	withDependentCompanies,
	withLargeCustomers,
} from "@/test/fixtures/company/with-large-customers";
import {
	SAMPLE_COMPANIES,
	SAMPLE_YEARS,
	statementsWithFigures,
	tabFiguresOf,
	tabsWithFigures,
} from "./TabFigures.logic";

const APPLE = parseCompanyFile(goldCompanyFiles.AAPL);

/** Apple reports no operating income per region. */
const SEGMENT_TITLES = [
	"Revenue by segment",
	"Operating income by segment",
	"Revenue by region",
];

/** The first row of the first table of `tab` for Apple: its name and its last value. */
function firstRowOf(tab: TabKey) {
	const row = tabFiguresOf(APPLE, tab)[0].rows[0];
	return [row.name, row.values.at(-1)];
}

describe("statementsWithFigures", () => {
	it("should give the balance sheet and the cash flow when the company reports both", () => {
		const expectedResult = ["balance-sheet", "cash-flow"];

		const result = statementsWithFigures(APPLE).map(({ segment }) => segment);

		expect(result).toEqual(expectedResult);
	});

	it("should leave out the cash flow when the company reports none of its lines", () => {
		const { annual } = APPLE.financials;
		const noCashFlow = {
			...annual,
			line: () => [],
			metrics: { ...annual.metrics, freeCashFlow: [] },
		};

		const expectedResult = ["balance-sheet"];

		const result = statementsWithFigures({
			...APPLE,
			financials: { ...APPLE.financials, annual: noCashFlow },
		}).map(({ segment }) => segment);

		expect(result).toEqual(expectedResult);
	});
});

describe("tabsWithFigures", () => {
	it("should keep Segments when the company reports large customers and no segment", () => {
		const expectedResult = true;

		const result = tabsWithFigures(onlyLargeCustomers()).some(
			({ key }) => key === "segments",
		);

		expect(result).toBe(expectedResult);
	});

	it("should keep Segments when the company file holds only dependent companies", () => {
		const expectedResult = true;

		const result = tabsWithFigures(onlyDependentCompanies()).some(
			({ key }) => key === "segments",
		);

		expect(result).toBe(expectedResult);
	});

	it("should leave out Overview, Filings, and Segments when the company reports no segment", () => {
		const segments = { ...APPLE.segments, segments: [] };

		const expectedResult = [
			"financials",
			"shareholderReturns",
			"capitalStructure",
		];

		const result = tabsWithFigures({ ...APPLE, segments }).map(
			({ key }) => key,
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("tabFiguresOf", () => {
	it.each([
		[
			"balance",
			[
				"Total assets",
				"Current assets",
				"Cash and investments",
				"Total liabilities",
				"Current liabilities",
				"Total equity",
			],
		],
		[
			"cashFlow",
			[
				"Operating cash flow",
				"Investing cash flow",
				"Financing cash flow",
				"Free cash flow",
			],
		],
	] as const)(
		"should show only the lines of the statement when the page is of %s",
		(statement, expectedResult) => {
			const [table] = tabFiguresOf(APPLE, "financials", statement);
			const result = table.rows.map(({ name }) => name);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should show only the tables of the breakdown when the page is of the products", () => {
		const expectedResult = ["Revenue by product"];

		const result = tabFiguresOf(appleWithProducts(), "segments", "product").map(
			({ title }) => title,
		);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["financials", ["Revenue", "$478.8B"]],
		["segments", ["Americas", "$198.1B"]],
		["shareholderReturns", ["Dividends paid", "$15.7B"]],
		["capitalStructure", ["Total long-term debt", "$78.1B"]],
	] as const)(
		"should start with the main line of the tab when the tab is %s",
		(tab, expectedResult) => {
			const result = firstRowOf(tab);

			expect(result).toEqual(expectedResult);
		},
	);

	it.each([
		"financials",
		"segments",
		"shareholderReturns",
		"capitalStructure",
	] as const)(
		"should show the last five fiscal years and no more when %s has a longer history",
		(tab) => {
			const expectedResult = ["FY2022", "FY2023", "FY2024", "FY2025", "FY2026"];

			const result = tabFiguresOf(APPLE, tab)[0].columns.map(
				({ label }) => label,
			);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should give each row one value per fiscal year when the history is longer", () => {
		const expectedResult = [SAMPLE_YEARS];

		const lengths = tabFiguresOf(APPLE, "financials")[0].rows.map(
			({ values }) => values.length,
		);
		const result = [...new Set(lengths)];

		expect(result).toEqual(expectedResult);
	});

	it.each(["overview", "filings"] as const)(
		"should return no table when the tab is %s",
		(tab) => {
			const expectedResult: unknown[] = [];

			const result = tabFiguresOf(APPLE, tab);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should return no table when the company reports no segment", () => {
		const file = {
			...APPLE,
			segments: { ...APPLE.segments, segments: [] },
		};

		const expectedResult: unknown[] = [];

		const result = tabFiguresOf(file, "segments");

		expect(result).toEqual(expectedResult);
	});

	it("should leave out the operating income by region when the company reports none", () => {
		const expectedResult = SEGMENT_TITLES;

		const result = tabFiguresOf(APPLE, "segments").map(({ title }) => title);

		expect(result).toEqual(expectedResult);
	});

	it("should show each product once when the company files it inside a segment too", () => {
		const file = appleWithProducts();
		const { segments } = file.segments;
		const inAmericas = segments
			.filter(({ axis }) => axis === "product")
			.map((product) => ({ ...product, parentMember: "AmericasSegment" }));
		const withBoth = {
			...file,
			segments: { ...file.segments, segments: [...segments, ...inAmericas] },
		};

		const expectedResult = tabFiguresOf(file, "segments");

		const result = tabFiguresOf(withBoth, "segments");

		expect(result).toEqual(expectedResult);
	});

	it("should add the revenue by product when the company reports products", () => {
		const expectedResult = [...SEGMENT_TITLES, "Revenue by product"];

		const result = tabFiguresOf(appleWithProducts(), "segments").map(
			({ title }) => title,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should add the customers of the newest year alone when the company reports large customers", () => {
		const expectedResult = {
			title: "Large customers",
			caption: "Share of the total revenue, as filed",
			head: "Fiscal year",
			columns: ["FY2026"],
			rows: [
				["Example Stores Inc.", "29.0%"],
				["Customer A", "10.4%"],
			],
		};

		const customers = tabFiguresOf(withLargeCustomers(), "segments").at(-1);
		const result = {
			...customers,
			columns: customers?.columns.map(({ label }) => label),
			rows: customers?.rows.map(({ name, values }) => [name, ...values]),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should list the groups after the single customers when a year holds both", () => {
		const file = withLargeCustomers([
			["2026-01-25", "Ten Largest Customers", 0.73, null, true],
			["2026-01-25", "Largest Customer", 0.24],
		]);

		const expectedResult = ["Largest Customer", "Ten Largest Customers"];

		const result = tabFiguresOf(file, "segments")
			.at(-1)
			?.rows.map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should list the companies that name this one when the company file holds them", () => {
		const expectedResult = {
			title: "Companies that rely on EXAMPLE CORP",
			head: "Company",
			columns: ["Share", "Fiscal year"],
			rows: [
				["Example Supplier Corp", "41.0%", "FY2025"],
				["Example Foods Inc.", "17.0%", "FY2026"],
			],
		};

		const table = tabFiguresOf(withDependentCompanies(), "segments").at(-1);
		const result = {
			title: table?.title,
			head: table?.head,
			columns: table?.columns.map(({ label }) => label),
			rows: table?.rows.map(({ name, values }) => [name, ...values]),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should list only the largest shares when many companies name this one", () => {
		const expectedResult = {
			rowCount: SAMPLE_COMPANIES,
			caption: "Share of their total revenue · the 5 largest of 21 shares",
		};

		const table = tabFiguresOf(manyDependentCompanies(), "segments").at(-1);
		const result = { rowCount: table?.rows.length, caption: table?.caption };

		expect(result).toEqual(expectedResult);
	});

	it("should say that later years hold no customer when the last fiscal year has none", () => {
		const file = withLargeCustomers([["2025-01-26", "Customer A", 0.12]]);

		const expectedResult =
			"Share of the total revenue, as filed · none in our data after FY2025";

		const result = tabFiguresOf(file, "segments").at(-1)?.caption;

		expect(result).toBe(expectedResult);
	});

	it("should leave a line out when it has no value in these years", () => {
		const expectedResult = ["Revenue", "Free cash flow"];

		const result = tabFiguresOf(
			parseCompanyFile(minimalCompanyFile()),
			"financials",
		)[0].rows.map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should print a dash when one of the years has no value", () => {
		const expectedResult = "—";

		const result = tabFiguresOf(
			parseCompanyFile(goldCompanyFiles.GOOGL),
			"shareholderReturns",
		)[0].rows[0].values[0];

		expect(result).toBe(expectedResult);
	});
});
