import { parseScreenerFile } from "../../../lib/screener/fileScreenerSource";
import type { ScreenerRow } from "../../../lib/screener/source";
import screenerFile from "./screener.json";

/** The six companies of `screener.json` in this folder, in file order. */
export const GOLD_SCREENER_ROWS: readonly ScreenerRow[] =
	parseScreenerFile(screenerFile).rows;

/** A row with every numeric field `null`, and `overrides` on top. */
export function makeScreenerRow(
	overrides: Partial<ScreenerRow> = {},
): ScreenerRow {
	return {
		cik: "0000000001",
		ticker: "ACME",
		name: "ACME CORP",
		currency: "USD",
		latestQuarterEnd: "2026-09-30",
		active: true,
		latestFiled: "2026-10-30",
		revenueTtm: null,
		revenueGrowthTtm: null,
		grossMarginTtm: null,
		operatingMarginTtm: null,
		netIncomeTtm: null,
		netMarginTtm: null,
		researchDevelopmentShareTtm: null,
		freeCashFlowTtm: null,
		freeCashFlowMarginTtm: null,
		cashAndInvestments: null,
		longTermDebt: null,
		netDebt: null,
		equity: null,
		sharesOutstanding: null,
		sharesChange1y: null,
		...overrides,
	};
}

/**
 * A made-up company whose filings give the revenue and the gross margin only.
 * Every other default column of the table is `null`.
 */
export const SPARSE_SCREENER_ROW: ScreenerRow = makeScreenerRow({
	cik: "0000000002",
	ticker: "SPRS",
	name: "SPARSE FILINGS CORP",
	revenueTtm: 1_250_000_000,
	grossMarginTtm: 0.412,
});

/** A made-up company that stopped filing. It last filed on 2024-02-02. */
export const STOPPED_FILER_SCREENER_ROW: ScreenerRow = makeScreenerRow({
	cik: "0000000003",
	ticker: "GONE",
	name: "GONE CORP",
	latestQuarterEnd: "2023-12-31",
	active: false,
	latestFiled: "2024-02-02",
	revenueTtm: 310_000_000,
});

/** Two made-up companies that report in EUR and one that reports in CNY. Each amount is larger than those of the gold companies. */
export const OTHER_CURRENCY_SCREENER_ROWS: readonly ScreenerRow[] = [
	{ cik: "0000000004", ticker: "EXEUR", name: "EURO CORP", currency: "EUR" },
	{
		cik: "0000000005",
		ticker: "EXEUB",
		name: "SECOND EURO CORP",
		currency: "EUR",
	},
	{ cik: "0000000006", ticker: "EXCNY", name: "YUAN CORP", currency: "CNY" },
].map((company, index) =>
	makeScreenerRow({
		...company,
		revenueTtm: (index + 1) * 1e12,
		operatingMarginTtm: 0.2,
		netDebt: (index + 1) * 1e11,
	}),
);

/** The six gold companies and {@link SPARSE_SCREENER_ROW}, for stories. */
export const STORY_SCREENER_ROWS: readonly ScreenerRow[] = [
	...GOLD_SCREENER_ROWS,
	SPARSE_SCREENER_ROW,
];
