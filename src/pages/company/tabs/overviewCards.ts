import type {
	ChartPeriod,
	ChartSeries,
	ChartSeriesProps,
} from "../../../components/company/ChartCard";
import { formatInUnit } from "../../../components/company/format";
import type {
	CompanyFile,
	FinancialMetrics,
	FinancialsBlock,
	FiscalPeriod,
} from "../../../lib/company/companyFile";
import { derivedQuarters } from "../../../lib/company/derivedQuarters";
import type { PeriodView } from "../../../lib/company/tabs";

/** A quarterly chart shows the latest 20 quarters, five fiscal years (DESIGN.md §8 "The period window"). */
export const QUARTER_WINDOW = 20;

/** One chart card of Overview, ready to draw. */
export interface OverviewCard {
	/** The number of the card, such as `1.2`. */
	readonly number: string;
	readonly title: string;
	/** Names the periods and the unit, such as `FY2014 to FY2026 · USD`. */
	readonly caption: string;
	/** Names the chart for a screen reader, such as `Margins, FY2014 to FY2026`. */
	readonly label: string;
	readonly form: "bars" | "lines";
	/** How many columns of a desktop the card takes. */
	readonly span: 1 | 2;
	/** `true` draws the latest period in `primary`. */
	readonly emphasizesLatest: boolean;
	/** Writes a value tick, such as `25%`. `undefined` leaves the chart its compact number. */
	readonly formatTick?: (value: number) => string;
	readonly data: ChartSeriesProps;
}

/** One series of a chart: a line or a metric of the file, and the lines that its value reads. */
export type SeriesSource = {
	readonly key: string;
	readonly name: string;
	/** The lines whose derived quarters make a value of the series derived. */
	readonly reads: readonly string[];
} & ({ readonly line: string } | { readonly metric: keyof FinancialMetrics });

/** What a card shows: an amount in the currency of the file, or a ratio as a percent. */
type CardUnit =
	| { readonly kind: "amount" }
	| { readonly kind: "percent"; readonly caption: string };

interface CardSource {
	readonly number: string;
	readonly title: string;
	/** The chart for a screen reader, before its periods, such as `Margins`. */
	readonly name: string;
	readonly form: OverviewCard["form"];
	readonly span: OverviewCard["span"];
	readonly emphasizesLatest: boolean;
	readonly unit: CardUnit;
	readonly series: readonly SeriesSource[];
}

/** Cards 1.1 to 1.4, in the order and with the series of DESIGN.md §8 "Overview". */
const CARDS: readonly CardSource[] = [
	{
		number: "1.1",
		title: "Revenue and Net Income",
		name: "Revenue and net income",
		form: "bars",
		span: 2,
		emphasizesLatest: false,
		unit: { kind: "amount" },
		series: [
			{ key: "revenue", name: "Revenue", line: "Revenue", reads: ["Revenue"] },
			{
				key: "netIncome",
				name: "Net income",
				line: "NetIncome",
				reads: ["NetIncome"],
			},
		],
	},
	{
		number: "1.2",
		title: "Margins",
		name: "Margins",
		form: "lines",
		span: 1,
		emphasizesLatest: false,
		unit: { kind: "percent", caption: "share of revenue" },
		series: [
			{
				key: "grossMargin",
				name: "Gross margin",
				metric: "grossMargin",
				reads: ["GrossProfit", "Revenue"],
			},
			{
				key: "operatingMargin",
				name: "Operating margin",
				metric: "operatingMargin",
				reads: ["OperatingIncome", "Revenue"],
			},
			{
				key: "netMargin",
				name: "Net margin",
				metric: "netMargin",
				reads: ["NetIncome", "Revenue"],
			},
		],
	},
	{
		number: "1.3",
		title: "Revenue Growth",
		name: "Revenue growth against the period a year before",
		form: "bars",
		span: 1,
		emphasizesLatest: true,
		unit: { kind: "percent", caption: "against the period a year before" },
		series: [
			{
				key: "revenueGrowth",
				name: "Revenue growth",
				metric: "revenueGrowth",
				reads: ["Revenue"],
			},
		],
	},
	{
		number: "1.4",
		title: "Free Cash Flow Against Shareholder Returns",
		name: "Free cash flow against repurchases and dividends",
		form: "bars",
		span: 1,
		emphasizesLatest: false,
		unit: { kind: "amount" },
		series: [
			{
				key: "freeCashFlow",
				name: "Free cash flow",
				metric: "freeCashFlow",
				reads: ["OperatingCashFlow", "CapitalExpenditures"],
			},
			{
				key: "shareholderReturns",
				name: "Repurchases and dividends",
				metric: "shareholderReturns",
				reads: ["ShareRepurchases", "DividendsPaid"],
			},
		],
	},
];

/**
 * Returns cards 1.1 to 1.4 of Overview for the view of the Annual / Quarterly
 * switch. The annual view shows every fiscal year of the file, and the
 * quarterly view the latest {@link QUARTER_WINDOW} quarters. A quarterly value
 * is derived when it rests on a derived quarter of a line that it reads. The
 * annual block holds no derived quarters, so an annual value is never derived.
 */
export function overviewCards(
	file: CompanyFile,
	view: PeriodView,
): OverviewCard[] {
	const block = file.financials[view];
	const from = windowStart(block, view);
	const periods = block.periods.slice(from).map(toChartPeriod);
	const span = periodSpan(block.periods.slice(from));
	const formatAmount = amountFormat(file.company.currency);
	return CARDS.map(({ unit, series, name, ...card }) => {
		const format = unit.kind === "amount" ? formatAmount : formatPercent;
		return {
			...card,
			caption: [
				span,
				unit.kind === "amount" ? file.company.currency : unit.caption,
			]
				.filter((part) => part !== "")
				.join(" · "),
			label: span === "" ? name : `${name}, ${span}`,
			formatTick: unit.kind === "percent" ? formatPercentTick : undefined,
			data: {
				periods,
				series: series.map((source) =>
					toChartSeries(block, view, source, format),
				),
			},
		};
	});
}

/**
 * Returns the index of the first period that a chart of `view` shows: `0`
 * for the annual view, and the start of the latest {@link QUARTER_WINDOW}
 * quarters for the quarterly view.
 */
export function windowStart(block: FinancialsBlock, view: PeriodView): number {
	return view === "quarterly"
		? Math.max(0, block.periods.length - QUARTER_WINDOW)
		: 0;
}

/**
 * Returns the series of `source` in the window of `view`. A quarterly value
 * is derived when it rests on a derived quarter of a line that it reads.
 */
export function toChartSeries(
	block: FinancialsBlock,
	view: PeriodView,
	source: SeriesSource,
	format: (value: number) => string,
): ChartSeries {
	const from = windowStart(block, view);
	const values =
		"line" in source ? block.line(source.line) : block.metrics[source.metric];
	const derived =
		view === "quarterly" ? derivedQuarters(block, source.reads) : [];
	return {
		key: source.key,
		name: source.name,
		points: values.slice(from).map((value, index) => ({
			value,
			derived: derived[from + index] === true,
		})),
		format,
	};
}

/** Names the periods of a chart, such as `FY2014 to FY2026`, or `""` when it has none. */
export function periodSpan(periods: readonly FiscalPeriod[]): string {
	const first = periods[0];
	const last = periods[periods.length - 1];
	if (first === undefined || last === undefined) return "";
	return first === last ? first.label : `${first.label} to ${last.label}`;
}

/**
 * Returns the writer of an amount in `currency`, the ISO code of the filing
 * currency. It writes the short form with the symbol of the currency, such
 * as `$416.2B`, `€750.0M`, or `−$34.8B`. The tooltip and the "Data" table
 * show it. The value axis keeps plain numbers, and the caption names the code.
 */
export function amountFormat(currency: string): (value: number) => string {
	const compact = new Intl.NumberFormat("en-US", {
		style: "currency",
		currency,
		notation: "compact",
		minimumFractionDigits: 1,
		maximumFractionDigits: 1,
	});
	return (value) => compact.format(value).replace("-", "−");
}

/** Writes a ratio as a percent, such as `27.6%` for `0.276`. */
function formatPercent(value: number): string {
	return formatInUnit(value, "percent");
}

/** Writes a value tick of a ratio as a percent with a true minus, such as `−10%` or `0.5%`. */
export function formatPercentTick(value: number): string {
	// Rounds away the float error of `value * 100`, such as 0.5000000000000001.
	return `${Number((value * 100).toPrecision(12))}%`.replace("-", "−");
}

/** Turns a fiscal period into the period of a chart. */
export function toChartPeriod({ label, endsOn }: FiscalPeriod): ChartPeriod {
	return { label, end: endsOn };
}
