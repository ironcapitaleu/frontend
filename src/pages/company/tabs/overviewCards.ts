import type {
	ChartPeriod,
	ChartSeries,
	ChartSeriesProps,
} from "../../../components/company/ChartCard";
import { formatInUnit } from "../../../components/company/format";
import type {
	CompanyFile,
	FinancialMetrics,
	FiscalPeriod,
	ShareCount,
} from "../../../lib/company/companyFile";
import { derivedQuarters } from "../../../lib/company/derivedQuarters";
import type { PeriodView } from "../../../lib/company/tabs";

/** A quarterly chart shows the latest 20 quarters, five fiscal years (DESIGN.md §8 "The period window"). */
export const QUARTER_WINDOW = 20;

/** Writes a share count in a short form with two decimals. */
const SHARE_COUNT = new Intl.NumberFormat("en-US", {
	notation: "compact",
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});

/** One chart card of Overview, ready to draw. */
export interface OverviewCard {
	/** The number of the card, such as `1.2`. */
	readonly number: string;
	readonly title: string;
	/** Names the periods and the unit, such as `FY2014 to FY2026 · USD`. */
	readonly caption: string;
	/** The muted line under the chart, such as the splits of card 1.6. `null` when the card has none. */
	readonly note: string | null;
	/** Names the chart for a screen reader, such as `Margins, FY2014 to FY2026`. */
	readonly label: string;
	readonly form: "bars" | "lines";
	/** How many columns of a desktop the card takes. */
	readonly span: 1 | 2;
	/** `true` draws the latest period in `primary`. */
	readonly emphasizesLatest: boolean;
	/** Writes a value tick, such as `25%`. `undefined` leaves the chart its compact number. */
	readonly formatTick?: (value: number) => string;
	/** `false` lets the value axis of a line chart span the values alone, without a zero. */
	readonly holdsZero?: boolean;
	/** The periods and the series that the chart draws. */
	readonly data: ChartSeriesProps;
	/** The rows that the "Data" table adds under the series of the chart, such as the lines of a ratio. */
	readonly tableSeries: ChartSeriesProps["series"];
}

/** One series of a card: a line or a metric of the file, and the lines that its value reads. */
type SeriesSource = {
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
	/** Says when the values hold, before the periods of the caption, such as `At each period end`. */
	readonly moment?: string;
	readonly form: OverviewCard["form"];
	readonly span: OverviewCard["span"];
	readonly emphasizesLatest: boolean;
	readonly unit: CardUnit;
	readonly series: readonly SeriesSource[];
	/** The amounts that the "Data" table adds under the series, such as the lines of a ratio. */
	readonly tableAmounts?: readonly SeriesSource[];
}

/** Cards 1.1 to 1.5 and 1.7, in the order and with the series of DESIGN.md §8 "Overview". */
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
	{
		number: "1.5",
		title: "Cash and Investments Against Long-Term Debt",
		name: "Cash and investments against long-term debt",
		moment: "At each period end",
		form: "bars",
		span: 1,
		emphasizesLatest: false,
		unit: { kind: "amount" },
		series: [
			{
				key: "cashAndInvestments",
				name: "Cash and investments",
				metric: "cashAndInvestments",
				reads: ["CashAndEquivalents", "ShortTermInvestments"],
			},
			{
				key: "longTermDebt",
				name: "Long-term debt",
				line: "LongTermDebt",
				reads: ["LongTermDebt"],
			},
		],
	},
	{
		number: "1.7",
		title: "Research and Development",
		name: "Research and development as a share of revenue",
		form: "lines",
		span: 1,
		emphasizesLatest: false,
		unit: { kind: "percent", caption: "share of revenue" },
		series: [
			{
				key: "researchDevelopmentShare",
				name: "R&D share of revenue",
				metric: "researchDevelopmentShare",
				reads: ["ResearchDevelopment", "Revenue"],
			},
		],
		tableAmounts: [
			{
				key: "researchDevelopment",
				name: "Research and development",
				line: "ResearchDevelopment",
				reads: ["ResearchDevelopment"],
			},
			{ key: "revenue", name: "Revenue", line: "Revenue", reads: ["Revenue"] },
		],
	},
];

/**
 * Returns cards 1.1 to 1.7 of Overview for the view of the Annual / Quarterly
 * switch. The annual view shows every fiscal year of the file, and the
 * quarterly view the latest {@link QUARTER_WINDOW} quarters. A quarterly value
 * is derived when it rests on a derived quarter of a line that it reads. The
 * annual block holds no derived quarters, so an annual value is never derived.
 * Card 1.6 ignores the switch and shows the shares at every balance sheet date.
 */
export function overviewCards(
	file: CompanyFile,
	view: PeriodView,
): OverviewCard[] {
	return [
		...CARDS.map((card) => periodCard(file, view, card)),
		sharesCard(file.shares),
	].sort((a, b) => a.number.localeCompare(b.number, "en", { numeric: true }));
}

/** Draws one card of {@link CARDS} on the block of `view`. */
function periodCard(
	file: CompanyFile,
	view: PeriodView,
	{ unit, series, tableAmounts = [], name, moment, ...card }: CardSource,
): OverviewCard {
	const block = file.financials[view];
	const from =
		view === "quarterly"
			? Math.max(0, block.periods.length - QUARTER_WINDOW)
			: 0;
	const span = periodSpan(block.periods.slice(from));
	const formatAmount = amountFormat(file.company.currency);
	const toSeries = (
		source: SeriesSource,
		format: (value: number) => string,
	): ChartSeries => {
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
	};
	const format = unit.kind === "amount" ? formatAmount : formatPercent;
	const when = [moment, span].filter(
		(part) => part !== undefined && part !== "",
	);
	return {
		...card,
		caption: [
			when.join(", "),
			unit.kind === "amount" ? file.company.currency : unit.caption,
		]
			.filter((part) => part !== "")
			.join(" · "),
		note: null,
		label: span === "" ? name : `${name}, ${span}`,
		formatTick: unit.kind === "percent" ? formatPercentTick : undefined,
		data: {
			periods: block.periods.slice(from).map(toChartPeriod),
			series: series.map((source) => toSeries(source, format)),
		},
		tableSeries: tableAmounts.map((source) => toSeries(source, formatAmount)),
	};
}

/**
 * Draws card 1.6, the shares outstanding at every balance sheet date, on the
 * basis of the latest split. A note under the chart names each split.
 */
function sharesCard(shares: readonly ShareCount[]): OverviewCard {
	const span = periodSpan(shares.map(({ period }) => period));
	const name = "Shares outstanding";
	return {
		number: "1.6",
		title: "Shares Outstanding",
		caption: "Every balance sheet date · adjusted for stock splits",
		note: splitNote(shares),
		label: span === "" ? name : `${name}, ${span}`,
		form: "lines",
		span: 1,
		emphasizesLatest: false,
		holdsZero: false,
		data: {
			periods: shares.map(({ period }) => toChartPeriod(period)),
			series: [
				{
					key: "sharesOutstanding",
					name: "Shares",
					points: shares.map(({ sharesOutstanding }) => ({
						value: sharesOutstanding,
					})),
					format: formatShares,
				},
			],
		},
		tableSeries: [],
	};
}

/**
 * Names each split that the split factors of `shares` show, such as `Values
 * before the 4-for-1 split of 2020 are restated on the new basis.`, or
 * returns `null` when they show none. A split shows where the factor changes
 * from one balance sheet date to the next. The file holds no date of the
 * split, so the note names the year of the first balance sheet date on the
 * new basis.
 */
export function splitNote(shares: readonly ShareCount[]): string | null {
	const splits = shares.flatMap((share, index) => {
		const before = shares[index - 1];
		if (before === undefined || before.splitFactor === share.splitFactor)
			return [];
		const ratio = splitRatio(before.splitFactor / share.splitFactor);
		return [`the ${ratio} split of ${share.period.endsOn.slice(0, 4)}`];
	});
	if (splits.length === 0) return null;
	return `Values before ${joinAnd(splits)} are restated on the new basis.`;
}

/** Writes the ratio of a split, such as `4-for-1`, `3-for-2`, or `1-for-10` for a reverse split. */
function splitRatio(ratio: number): string {
	for (let old = 1; old <= 10; old += 1) {
		const shares = ratio * old;
		const whole = Math.round(shares);
		if (whole >= 1 && Math.abs(shares - whole) < 1e-6)
			return `${whole}-for-${old}`;
	}
	return `${Number(ratio.toPrecision(3))}-for-1`;
}

/** Joins phrases as a list in prose: `a`, `a and b`, or `a, b, and c`. */
function joinAnd(parts: readonly string[]): string {
	if (parts.length <= 2) return parts.join(" and ");
	return `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}`;
}

/** Writes a share count in a short form with two decimals, such as `14.53B`, so a small buyback still shows. */
export function formatShares(value: number): string {
	return SHARE_COUNT.format(value);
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

function toChartPeriod({ label, endsOn }: FiscalPeriod): ChartPeriod {
	return { label, end: endsOn };
}
