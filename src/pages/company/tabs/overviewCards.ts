import type {
	ChartSeries,
	ChartSeriesProps,
} from "../../../components/company/ChartCard";
import type { ValueBounds } from "../../../components/company/periodChart";
import type {
	CompanyFile,
	FiscalPeriod,
	ShareCount,
} from "../../../lib/company/companyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import {
	amountFormat,
	balanceAtStart,
	formatPercent,
	formatPercentTick,
	lessLines,
	lineSeries,
	overAverage,
	periodSpan,
	QUARTER_WINDOW,
	type SeriesSource,
	toChartPeriod,
	toChartSeries,
	windowStart,
} from "./chartSeries";
import { debtLine } from "./debtLine";
import { NO_OPERATING_MARGIN_NOTE, notReportedIn } from "./notReported";
import { noTotalReason, shareChoices } from "./shareChoices";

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
	/** The values that a line chart draws to scale. A value past them draws on the bound. */
	readonly bounds?: ValueBounds;
	/** `true` when the card shows the fiscal years in the quarterly view too. */
	readonly isAnnualOnly?: boolean;
	/** The periods and the series that the chart draws. */
	readonly data: ChartSeriesProps;
	/** The rows that the "Data" table adds under the series of the chart, such as the lines of a ratio. */
	readonly tableSeries: ChartSeriesProps["series"];
}

/**
 * The returns that card 1.8 draws to scale. A return on a very small equity
 * can pass 1,000%, and the return on assets then looks like zero.
 */
export const RETURN_BOUNDS: ValueBounds = { low: -2, high: 2 };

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
	/** The muted line under the chart. */
	readonly note?: string;
	/** The amounts that the "Data" table adds under the series, such as the lines of a ratio. */
	readonly tableAmounts?: readonly SeriesSource[];
	/**
	 * `true` leaves out a series that has no value in any period of the card,
	 * unless no series has one. A series that stands alone then gives its name to
	 * the caption, because a chart of one series has no legend.
	 */
	readonly dropsEmptySeries?: boolean;
}

const NET_MARGIN: SeriesSource = {
	key: "netMargin",
	name: "Net margin",
	metric: "netMargin",
	reads: ["NetIncome", "Revenue"],
};

/** The series of card 1.2 for a bank. Gold leaves its gross margin and its operating margin empty. */
const BANK_MARGINS: readonly SeriesSource[] = [
	{
		key: "pretaxMargin",
		name: "Pretax margin",
		metric: "pretaxMargin",
		reads: ["PretaxIncome", "Revenue"],
	},
	NET_MARGIN,
];

/**
 * Cards 1.1 to 1.5 and 1.7, in the order and with the series of DESIGN.md §8
 * "Overview". {@link withFileSeries} adds the debt of card 1.5.
 */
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
			lineSeries("revenue", "Revenue", "Revenue"),
			lineSeries("netIncome", "Net income", "NetIncome"),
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
			NET_MARGIN,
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
			lineSeries(
				"researchDevelopment",
				"Research and development",
				"ResearchDevelopment",
			),
			lineSeries("revenue", "Revenue", "Revenue"),
		],
	},
];

/**
 * Returns cards 1.1 to 1.8 of Overview for the view of the Annual / Quarterly
 * switch. The annual view shows every fiscal year of the file, and the
 * quarterly view the latest {@link QUARTER_WINDOW} quarters. A quarterly value
 * is derived when it rests on a derived quarter of a line that it reads. The
 * annual block holds no derived quarters, so an annual value is never derived.
 * Card 1.6 ignores the switch and shows the shares at every balance sheet date.
 * Card 1.8 ignores it too and shows every fiscal year.
 * Card 1.2 of a bank shows the series of {@link BANK_MARGINS} that have a
 * value, or both when neither has one.
 * The note of card 1.2 says when the latest annual report has no operating income.
 * Card 1.5 draws the debt line that {@link debtLine} picks.
 */
export function overviewCards(
	file: CompanyFile,
	view: PeriodView,
): OverviewCard[] {
	return [
		...CARDS.map((card) =>
			periodCard(file, view, withFileSeries(card, file, view)),
		),
		sharesCard(file),
		returnsCard(file),
	].sort((a, b) => a.number.localeCompare(b.number, "en", { numeric: true }));
}

/** Returns `card` with the series that depend on the file: the margins of a bank, the note on a missing operating margin, and the debt of card 1.5. */
function withFileSeries(
	card: CardSource,
	file: CompanyFile,
	view: PeriodView,
): CardSource {
	if (card.number === "1.2" && file.company.template === "bank")
		return { ...card, series: BANK_MARGINS, dropsEmptySeries: true };
	if (card.number === "1.2" && notReportedIn(file, "OperatingIncome") !== null)
		return { ...card, note: NO_OPERATING_MARGIN_NOTE };
	if (card.number === "1.5") {
		const debt = debtLine(file.financials[view]);
		return {
			...card,
			series: [...card.series, lineSeries(debt.key, debt.name, debt.line)],
		};
	}
	return card;
}

/** Draws one card of {@link CARDS} on the block of `view`. */
function periodCard(
	file: CompanyFile,
	view: PeriodView,
	{
		unit,
		series,
		tableAmounts = [],
		dropsEmptySeries = false,
		name,
		moment,
		note,
		...card
	}: CardSource,
): OverviewCard {
	const block = file.financials[view];
	const from = windowStart(block, view);
	const span = periodSpan(block.periods.slice(from));
	const formatAmount = amountFormat(file.company.currency);
	const toSeries = (
		source: SeriesSource,
		format: (value: number) => string,
	): ChartSeries => toChartSeries(block, view, source, format, from);
	const format = unit.kind === "amount" ? formatAmount : formatPercent;
	const all = series.map((source) => toSeries(source, format));
	const filled = all.filter(({ points }) =>
		points.some(({ value }) => value !== null),
	);
	const drawn = dropsEmptySeries && filled.length > 0 ? filled : all;
	const only = dropsEmptySeries && drawn.length === 1 ? drawn[0].name : null;
	const shown = unit.kind === "amount" ? file.company.currency : unit.caption;
	const when = [moment, span].filter(
		(part) => part !== undefined && part !== "",
	);
	return {
		...card,
		caption: [when.join(", "), only === null ? shown : `${only}, ${shown}`]
			.filter((part) => part !== "")
			.join(" · "),
		note: note ?? null,
		label: [only ?? name, span].filter((part) => part !== "").join(", "),
		formatTick: unit.kind === "percent" ? formatPercentTick : undefined,
		data: {
			periods: block.periods.slice(from).map(toChartPeriod),
			series: drawn,
		},
		tableSeries: tableAmounts.map((source) => toSeries(source, formatAmount)),
	};
}

/**
 * Draws card 1.6, the common shares outstanding at every balance sheet date, on the
 * basis of the latest split. A note under the chart names each split. If the
 * company files no total for the latest quarter or year, the note says so first.
 */
function sharesCard(file: CompanyFile): OverviewCard {
	const { shares } = file;
	const span = periodSpan(shares.map(({ period }) => period));
	const name = "Common shares outstanding";
	return {
		number: "1.6",
		title: "Common Shares Outstanding",
		caption: [
			span === ""
				? "Every balance sheet date"
				: `Every balance sheet date, ${span}`,
			"shares, adjusted for stock splits",
		].join(" · "),
		note:
			[
				shareChoices(file) && `${noTotalReason(file)}, only its classes.`,
				splitNote(shares),
			]
				.filter((part) => part !== null)
				.join(" ") || null,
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
					name: "Common shares",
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
 * Draws card 1.8, the return on equity, on assets, and on tangible equity of
 * each fiscal year. Each return is the net income over the average of the
 * balance at the start and at the end of the year. A year with no fiscal year
 * right before it has no return, because the annual periods hold no balance at
 * its start. The note says what tangible equity is. It names the years with a
 * missing line, and the years with a return on equity but none on tangible
 * equity. The "Data" table adds the net income and each balance.
 */
function returnsCard(file: CompanyFile): OverviewCard {
	const { annual } = file.financials;
	const span = periodSpan(annual.periods);
	const name = "Return on equity, on assets, and on tangible equity";
	const formatAmount = amountFormat(file.company.currency);
	const returnOn = (
		key: string,
		title: string,
		balance: readonly (number | null)[],
	): ChartSeries => ({
		key,
		name: title,
		points: returnsOn(file, balance).map((value) => ({ value })),
		format: formatPercent,
	});
	return {
		number: "1.8",
		title: "Return on Equity and Assets",
		caption: [
			span === "" ? "Annual only" : `Annual only, ${span}`,
			"net income over the average balance of the year",
		].join(" · "),
		note: tangibleEquityNote(file),
		label: span === "" ? name : `${name}, ${span}`,
		form: "lines",
		span: 2,
		emphasizesLatest: false,
		formatTick: formatPercentTick,
		bounds: RETURN_BOUNDS,
		isAnnualOnly: true,
		data: {
			periods: annual.periods.map(toChartPeriod),
			series: [
				returnOn("returnOnEquity", "Return on equity", annual.line("Equity")),
				returnOn("returnOnAssets", "Return on assets", annual.line("Assets")),
				returnOn(
					"returnOnTangibleEquity",
					"Return on tangible equity",
					tangibleEquity(file),
				),
			],
		},
		tableSeries: [
			lineSeries("netIncome", "Net income", "NetIncome"),
			lineSeries("equity", "Equity", "Equity"),
			lineSeries("assets", "Assets", "Assets"),
			lineSeries("goodwill", "Goodwill", "Goodwill"),
			lineSeries("intangibleAssets", "Intangible assets", "IntangibleAssets"),
		].map((source) => toChartSeries(annual, "annual", source, formatAmount)),
	};
}

/** Returns the net income of each fiscal year over the average of `balance` in that year. */
function returnsOn(
	{ financials: { annual } }: CompanyFile,
	balance: readonly (number | null)[],
): readonly (number | null)[] {
	return annual
		.line("NetIncome")
		.map((netIncome, year) =>
			overAverage(
				netIncome,
				balanceAtStart(annual.periods, balance, year),
				balance[year] ?? null,
			),
		);
}

/**
 * Returns the equity less goodwill and intangible assets at the end of each
 * fiscal year. Goodwill or intangible assets that the file does not hold count
 * as zero, so every year with an equity has a value.
 */
function tangibleEquity({
	financials: { annual },
}: CompanyFile): readonly (number | null)[] {
	return lessLines(annual.line("Equity"), [
		annual.line("Goodwill"),
		annual.line("IntangibleAssets"),
	]);
}

/**
 * Says what tangible equity is, and names the fiscal years whose goodwill or
 * intangible assets the file does not hold, such as `The company file has no
 * goodwill for FY2018 to FY2026.` It also names the years with a return on
 * equity but no return on tangible equity.
 */
function tangibleEquityNote(file: CompanyFile): string {
	const { annual } = file.financials;
	const equity = annual.line("Equity");
	const missing = [
		{ name: "goodwill", values: annual.line("Goodwill") },
		{ name: "intangible assets", values: annual.line("IntangibleAssets") },
	].flatMap(({ name, values }) => {
		const spans = yearSpans(
			annual.periods,
			(year) => equity[year] !== null && values[year] === null,
		);
		return spans.length === 0 ? [] : [`no ${name} for ${joinAnd(spans)}`];
	});
	const definition =
		"Tangible equity is the equity less goodwill and intangible assets.";
	const onEquity = returnsOn(file, equity);
	const onTangibleEquity = returnsOn(file, tangibleEquity(file));
	const withoutReturn = yearSpans(
		annual.periods,
		(year) => onEquity[year] !== null && onTangibleEquity[year] === null,
	);
	return [
		definition,
		missing.length === 0
			? null
			: `The company file has ${missing.join(", and ")}. The return on tangible equity counts a missing value as zero.`,
		withoutReturn.length === 0
			? null
			: `The return on tangible equity has no value for ${joinAnd(withoutReturn)}, because the average tangible equity is not above zero.`,
	]
		.filter((sentence) => sentence !== null)
		.join(" ");
}

/** Names each run of fiscal years in a row that `matches`, such as `FY2018 to FY2024`. */
function yearSpans(
	periods: readonly FiscalPeriod[],
	matches: (year: number) => boolean,
): string[] {
	const runs: FiscalPeriod[][] = [];
	periods.forEach((period, year) => {
		if (!matches(year)) return;
		if (year > 0 && matches(year - 1)) runs[runs.length - 1].push(period);
		else runs.push([period]);
	});
	return runs.map(periodSpan);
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
export function splitRatio(ratio: number): string {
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
