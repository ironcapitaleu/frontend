// The placeholder universe the screener shows until a real data source
// exists. The page takes its data through the `stocks` prop, so tests inject
// their own fixture and this list can change freely. Only the page and its
// own tests import it.

import type { Stock } from "@/components/screener/sample.logic";
import {
	completeSections,
	evaluateMetric,
	priceChangeOneMonth,
} from "@/lib/company/metrics";
import { meridianFinancials } from "@/lib/company/sample/financials";
import { meridianMasthead } from "@/lib/company/sample/masthead";
import { meridianOverview } from "@/lib/company/sample/overview";
import type {
	CompletedSections,
	Figure,
	MastheadSection,
	MetricKey,
} from "@/lib/company/types";
import type { ScreenerRow } from "@/lib/screener/source";

// The Meridian sections, as the company page reads them.
const MERIDIAN_SECTIONS = completeSections({
	masthead: meridianMasthead,
	overview: meridianOverview,
	financials: meridianFinancials,
	valuation: null,
	shareholderReturns: null,
	relationships: null,
	management: null,
	filings: null,
});

// The screener names a country by its two-letter code and a sector by the
// coarse taxonomy of the other rows.
const COUNTRY_CODES: Readonly<Record<string, string>> = {
	"United States": "US",
};
const SECTORS: Readonly<Record<string, string>> = {
	Semiconductors: "Technology",
};

/**
 * Error indicating that the company sample has no figure for a column the
 * screener needs, such as a market cap whose metric does not resolve. It stops
 * the module from loading, so the row never shows `0` or `NaN`.
 */
export class MissingSampleFigure extends Error {
	constructor(column: string) {
		super(
			`[MissingSampleFigure] The company sample has no figure for a screener column, Input: '${column}'`,
		);
		this.name = "MissingSampleFigure";
	}
}

/**
 * Error indicating that the screener has no code for a sector or a country of
 * the company sample, so the row would add a filter chip of its own.
 */
export class UnmappedSampleCategory extends Error {
	constructor(field: "sector" | "country", value: string) {
		super(
			`[UnmappedSampleCategory] The screener has no code for a category of the company sample, Input: '${field} ${value}'`,
		);
		this.name = "UnmappedSampleCategory";
	}
}

/** The number in `figure`. Throws {@link MissingSampleFigure} when there is none. */
export function requiredFigure(column: string, figure: Figure): number {
	const value = figure === null ? Number.NaN : Number(figure.value);
	if (!Number.isFinite(value)) {
		throw new MissingSampleFigure(column);
	}
	return value;
}

/** The value of a metric. Throws {@link MissingSampleFigure} when it has none. */
function requiredMetric(key: MetricKey, sections: CompletedSections): number {
	const result = evaluateMetric(key, sections);
	return requiredFigure(key, result.kind === "value" ? result.claim : null);
}

/** The screener code of `value`. Throws {@link UnmappedSampleCategory} when `codes` has none. */
function requiredCode(
	codes: Readonly<Record<string, string>>,
	field: "sector" | "country",
	value: string,
): string {
	const code = codes[value];
	if (code === undefined) {
		throw new UnmappedSampleCategory(field, value);
	}
	return code;
}

/**
 * The screener row of a company with a company page. Each figure comes from
 * `masthead` and `sections`, so the row and the page agree. The port has no
 * P/Cash metric and no inventory line for the quick ratio, so both stay
 * `null`. A fraction becomes the percent the screener shows, such as
 * 0.012 → 1.2.
 *
 * Throws {@link MissingSampleFigure} when a figure does not resolve, and
 * {@link UnmappedSampleCategory} when the sector or the country has no
 * screener code.
 */
export function companyStock(
	masthead: MastheadSection,
	sections: CompletedSections,
): Stock {
	return {
		symbol: masthead.ticker.value,
		name: masthead.name,
		sector: requiredCode(SECTORS, "sector", masthead.sector),
		country: requiredCode(COUNTRY_CODES, "country", masthead.country),
		price: requiredFigure("price", masthead.price),
		marketCap: requiredMetric("marketCap", sections),
		changePercent1M:
			requiredFigure("changePercent1M", priceChangeOneMonth(masthead)) * 100,
		peRatio: requiredMetric("priceToEarnings", sections),
		priceToCash: null,
		priceToFcf: requiredMetric("priceToFreeCashFlow", sections),
		quickRatio: null,
		currentRatio: requiredMetric("currentRatio", sections),
		buybackYield: requiredMetric("buybackYield", sections) * 100,
		dividendYield: requiredMetric("dividendYield", sections) * 100,
		weekLow52: requiredFigure("weekLow52", masthead.low52Weeks),
		weekHigh52: requiredFigure("weekHigh52", masthead.high52Weeks),
	};
}

/** Meridian Semiconductor (MRDN), the one company with a company page. */
export const MERIDIAN_STOCK: Stock = companyStock(
	meridianMasthead,
	MERIDIAN_SECTIONS,
);

/**
 * Thirteen large companies across five countries, with sample figures.
 * {@link MERIDIAN_STOCK} leads the list, because it is the one with a company
 * page.
 */
export const SAMPLE_STOCKS: readonly Stock[] = [
	MERIDIAN_STOCK,
	{
		symbol: "AAPL",
		name: "Apple Inc.",
		sector: "Technology",
		country: "US",
		price: 172.5,
		marketCap: 2_650_000_000_000,
		changePercent1M: -3.2,
		peRatio: 28.4,
		priceToCash: 19.2,
		priceToFcf: 26.1,
		quickRatio: 0.91,
		currentRatio: 1.07,
		buybackYield: 3.8,
		dividendYield: 0.5,
		weekLow52: 163.08,
		weekHigh52: 199.62,
	},
	{
		symbol: "MSFT",
		name: "Microsoft Corp.",
		sector: "Technology",
		country: "US",
		price: 415.8,
		marketCap: 3_090_000_000_000,
		changePercent1M: 1.8,
		peRatio: 35.2,
		priceToCash: 28.6,
		priceToFcf: 41.7,
		quickRatio: 1.54,
		currentRatio: 1.83,
		buybackYield: 1.2,
		dividendYield: 0.7,
		weekLow52: 362.9,
		weekHigh52: 468.35,
	},
	{
		symbol: "JPM",
		name: "JPMorgan Chase",
		sector: "Finance",
		country: "US",
		price: 197.4,
		marketCap: 567_000_000_000,
		changePercent1M: -1.4,
		peRatio: 11.2,
		priceToCash: null,
		priceToFcf: null,
		quickRatio: null,
		currentRatio: null,
		buybackYield: 2.1,
		dividendYield: 2.3,
		weekLow52: 172.11,
		weekHigh52: 223.72,
	},
	{
		symbol: "XOM",
		name: "Exxon Mobil Corp.",
		sector: "Energy",
		country: "US",
		price: 109.2,
		marketCap: 470_000_000_000,
		changePercent1M: -4.7,
		peRatio: 14.1,
		priceToCash: 8.4,
		priceToFcf: 12.3,
		quickRatio: 0.79,
		currentRatio: 1.48,
		buybackYield: 4.5,
		dividendYield: 3.7,
		weekLow52: 99.58,
		weekHigh52: 126.34,
	},
	{
		symbol: "JNJ",
		name: "Johnson & Johnson",
		sector: "Healthcare",
		country: "US",
		price: 158.3,
		marketCap: 382_000_000_000,
		changePercent1M: -0.6,
		peRatio: 16.2,
		priceToCash: 12.1,
		priceToFcf: 18.6,
		quickRatio: 0.98,
		currentRatio: 1.37,
		buybackYield: 2.0,
		dividendYield: 3.1,
		weekLow52: 143.12,
		weekHigh52: 175.87,
	},
	{
		symbol: "SAP",
		name: "SAP SE",
		sector: "Technology",
		country: "DE",
		price: 198.6,
		marketCap: 237_000_000_000,
		changePercent1M: 2.3,
		peRatio: 33.8,
		priceToCash: 24.1,
		priceToFcf: 39.4,
		quickRatio: 1.19,
		currentRatio: 1.42,
		buybackYield: 0.8,
		dividendYield: 1.3,
		weekLow52: 151.2,
		weekHigh52: 212.45,
	},
	{
		symbol: "BAYN",
		name: "Bayer AG",
		sector: "Healthcare",
		country: "DE",
		price: 9.5,
		marketCap: 9_300_000_000,
		changePercent1M: -8.5,
		peRatio: 7.8,
		priceToCash: 5.9,
		priceToFcf: 10.2,
		quickRatio: 1.11,
		currentRatio: 1.87,
		buybackYield: 0.0,
		dividendYield: 7.2,
		weekLow52: 7.84,
		weekHigh52: 17.32,
	},
	{
		symbol: "TM",
		name: "Toyota Motor Corp.",
		sector: "Consumer",
		country: "JP",
		price: 185.4,
		marketCap: 252_000_000_000,
		changePercent1M: -2.8,
		peRatio: 9.1,
		priceToCash: 7.4,
		priceToFcf: 11.8,
		quickRatio: 1.02,
		currentRatio: 1.24,
		buybackYield: 1.5,
		dividendYield: 2.8,
		weekLow52: 165.4,
		weekHigh52: 226.17,
	},
	{
		symbol: "HMC",
		name: "Honda Motor Co.",
		sector: "Consumer",
		country: "JP",
		price: 28.4,
		marketCap: 48_700_000_000,
		changePercent1M: -4.1,
		peRatio: 7.2,
		priceToCash: 5.1,
		priceToFcf: 8.9,
		quickRatio: 0.91,
		currentRatio: 1.13,
		buybackYield: 0.5,
		dividendYield: 3.3,
		weekLow52: 25.8,
		weekHigh52: 37.56,
	},
	{
		symbol: "HSBC",
		name: "HSBC Holdings",
		sector: "Finance",
		country: "GB",
		price: 41.7,
		marketCap: 163_000_000_000,
		changePercent1M: 0.4,
		peRatio: 7.9,
		priceToCash: null,
		priceToFcf: null,
		quickRatio: null,
		currentRatio: null,
		buybackYield: 3.0,
		dividendYield: 6.2,
		weekLow52: 35.4,
		weekHigh52: 46.8,
	},
	{
		symbol: "BP",
		name: "BP plc",
		sector: "Energy",
		country: "GB",
		price: 27.8,
		marketCap: 83_200_000_000,
		changePercent1M: -5.2,
		peRatio: 7.1,
		priceToCash: 5.0,
		priceToFcf: 9.8,
		quickRatio: 0.71,
		currentRatio: 1.19,
		buybackYield: 5.0,
		dividendYield: 5.8,
		weekLow52: 25.44,
		weekHigh52: 38.22,
	},
	{
		symbol: "NSRGY",
		name: "Nestlé S.A.",
		sector: "Consumer",
		country: "CH",
		price: 83.2,
		marketCap: 238_000_000_000,
		changePercent1M: -1.9,
		peRatio: 19.4,
		priceToCash: 15.3,
		priceToFcf: 22.7,
		quickRatio: 0.61,
		currentRatio: 0.86,
		buybackYield: 2.5,
		dividendYield: 2.9,
		weekLow52: 75.48,
		weekHigh52: 100.12,
	},
];

/**
 * The screener row of a sample stock, so the table, the medians, and the
 * cards render the sample data. The sample holds no fundamentals, so every
 * figure is `null` and reads as a dash. The CIK holds the symbol, so the page
 * selects a row and its stock by the same key.
 */
export function sampleRow(stock: Stock): ScreenerRow {
	return {
		cik: stock.symbol,
		ticker: stock.symbol,
		name: stock.name,
		currency: "USD",
		latestQuarterEnd: null,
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
	};
}
