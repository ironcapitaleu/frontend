import type {
	ChartPeriod,
	ChartSeriesProps,
} from "../../../components/company/ChartCard";
import { MISSING } from "../../../components/screener/format";
import type { CompanyFile } from "../../../lib/company/companyFile";
import { lastMonth } from "../../../lib/company/periodLabels";
import type { IsoDate } from "../../../lib/company/types";
import {
	amountFormat,
	balanceAtStart,
	formatPercent,
	formatPercentTick,
	overAverage,
	periodSpan,
	toChartPeriod,
} from "./chartSeries";
import { TOTAL_DEBT } from "./debtLine";

/**
 * Returns the line that card 5.1 shows when the fiscal year at `year` has no
 * debt maturities, such as `No debt maturities · FY2026`. `year` is an index
 * into the annual periods, the latest when left out. A file with no fiscal
 * year gets `No fiscal year`.
 */
export function noLadderLine(
	file: CompanyFile,
	year: number = latestYear(file),
): string {
	const period = file.financials.annual.periods[year];
	return period === undefined
		? "No fiscal year"
		: `No debt maturities · ${period.label}`;
}

/** The number of fiscal years that the year switch of Capital structure offers. */
export const SWITCH_YEARS = 5;

/**
 * Returns the fiscal years that the year switch offers: the latest
 * `SWITCH_YEARS` of `file`, oldest first, each with its index into the annual
 * periods and its label, such as `FY2026`.
 */
export function switchYears(
	file: CompanyFile,
): readonly { readonly index: number; readonly label: string }[] {
	const { periods } = file.financials.annual;
	return periods
		.map(({ label }, index) => ({ index, label }))
		.slice(-SWITCH_YEARS);
}

/**
 * Returns the end of the fiscal year at `year` as the one pinned period of
 * the bar cards, or none when `file` lacks the year. Every annual card draws
 * the periods of the file in its order, so one pin fits them all.
 */
export function pinnedYear(file: CompanyFile, year: number): readonly string[] {
	const end = file.financials.annual.periods[year]?.endsOn;
	return end === undefined ? [] : [end];
}

/**
 * Names the fiscal year at `year`, its end and the currency, such as
 * `FY2023 · 2023-09-30 · USD`, or `null` when `file` lacks the year.
 */
export function yearCaption(file: CompanyFile, year: number): string | null {
	const period = file.financials.annual.periods[year];
	return period === undefined
		? null
		: periodCaption(period, file.company.currency);
}

/** Writes the label, the end and the currency of one fiscal year. */
function periodCaption(
	{ label, endsOn }: { readonly label: string; readonly endsOn: string },
	currency: string,
): string {
	return [label, endsOn, currency].join(" · ");
}

/** Returns the index of the latest fiscal year of `file`, or `-1` when it has none. */
export function latestYear(file: CompanyFile): number {
	return file.financials.annual.periods.length - 1;
}

/** The number and the title of card 5.1, with or without a ladder. */
export const LADDER_HEADING = {
	number: "5.1",
	title: "Debt Maturity Ladder",
} as const;

/**
 * The end of the bucket of debt due after year five. That bucket has no last
 * day, so it takes the last date that an ISO date can name. The date only
 * sorts the bucket after the five years.
 */
const OPEN_END = "9999-12-31";

/** The years that the last bucket with a last day covers. The open bucket starts after them. */
const DATED_YEARS = 5;

/** One bucket of the debt maturity ladder: a line of the file and its column. */
export interface MaturityBucket {
	readonly concept: string;
	/** The label on the axis, in the tooltip, and in the "Data" table. */
	readonly label: string;
	/** The years after the fiscal year end at which the bucket ends, or `null` for no end. */
	readonly years: number | null;
}

/** The six buckets of the ladder, nearest first (`gold/DESIGN.md` in `arkad`). */
const BUCKETS: readonly MaturityBucket[] = [
	{ concept: "DebtDueInYearOne", label: "Y1", years: 1 },
	{ concept: "DebtDueInYearTwo", label: "Y2", years: 2 },
	{ concept: "DebtDueInYearThree", label: "Y3", years: 3 },
	{ concept: "DebtDueInYearFour", label: "Y4", years: 4 },
	{ concept: "DebtDueInYearFive", label: "Y5", years: DATED_YEARS },
	{ concept: "DebtDueAfterYearFive", label: "Later", years: null },
];

/** The year of a fiscal year label such as `FY2026`, or `null` for any other label. */
function fiscalYearOf(label: string): number | null {
	const match = /^FY(\d{4})$/.exec(label);
	return match ? Number(match[1]) : null;
}

/**
 * Returns the label of `bucket` in a ladder of the fiscal year `label`. Year
 * one after FY2026 is FY2027. A fiscal year label in another form keeps the
 * bucket labels `Y1` to `Y5`.
 */
export function bucketLabel(bucket: MaturityBucket, label: string): string {
	const year = fiscalYearOf(label);
	return bucket.years === null || year === null
		? bucket.label
		: `FY${year + bucket.years}`;
}

/** One chart card of Capital structure, ready to draw. */
export interface CapitalCard {
	/** The number of the card, such as `5.1`. */
	readonly number: string;
	readonly title: string;
	/** Names the date or the periods, and the currency, such as `FY2026 · 2026-09-26 · USD`. */
	readonly caption: string;
	/** Names the chart for a screen reader. */
	readonly label: string;
	/** The columns and the series that the chart draws. */
	readonly data: ChartSeriesProps;
	/** Writes a value tick, such as `10×`. `undefined` leaves the chart its compact number. */
	readonly formatTick?: (value: number) => string;
	/** The rows that the "Data" table adds under the series of the chart, such as the amounts of a ratio. */
	readonly tableSeries?: ChartSeriesProps["series"];
	/** `stacked` stacks the series as parts of a whole. Leave it out to draw them side by side. */
	readonly layout?: "grouped" | "stacked";
}

/**
 * Returns card 5.1, the debt that falls due in each of the next five years
 * and after them, as of the end of the fiscal year at `year`, the latest
 * when left out. Each bucket is one column. A bucket that the company did not
 * tag is `null`, so it draws no bar. Returns `null` when that fiscal year has
 * no bucket at all.
 */
export function maturityLadderCard(
	file: CompanyFile,
	year: number = latestYear(file),
): CapitalCard | null {
	const { annual } = file.financials;
	const period = annual.periods[year];
	if (period === undefined) return null;
	const values = BUCKETS.map(
		({ concept }) => annual.line(concept)[year] ?? null,
	);
	if (values.every((value) => value === null)) return null;
	const { currency } = file.company;
	return {
		...LADDER_HEADING,
		caption: periodCaption(period, currency),
		label: `Debt due by year, at the end of ${period.label}`,
		data: {
			periods: BUCKETS.map((bucket) =>
				bucketColumn(bucket, period.endsOn, bucketLabel(bucket, period.label)),
			),
			series: [
				{
					key: "debtDue",
					name: "Debt due",
					points: values.map((value) => ({ value })),
					format: amountFormat(currency),
				},
			],
		},
	};
}

/**
 * Returns the column of `bucket`, labeled `label`, for a ladder at the fiscal
 * year end `yearEnd`. The column ends `bucket.years` years after `yearEnd`,
 * so the columns sort nearest first.
 */
function bucketColumn(
	bucket: MaturityBucket,
	yearEnd: string,
	label: string,
): ChartPeriod {
	if (bucket.years === null)
		return {
			label,
			end: OPEN_END,
			detail: `After ${lastMonth(yearsAfter(yearEnd, DATED_YEARS))}`,
		};
	return { label, end: yearsAfter(yearEnd, bucket.years) };
}

/** Returns the ISO date `years` years after `date`. */
function yearsAfter(date: string, years: number): IsoDate {
	const shifted = new Date(`${date}T00:00:00Z`);
	shifted.setUTCFullYear(shifted.getUTCFullYear() + years);
	return shifted.toISOString().slice(0, 10) as IsoDate;
}

/** One figure above a chart, such as the debt due within three years above the ladder. */
export interface LeadFigure {
	readonly label: string;
	/** The figure, such as `$11.3B` or `2.19B`, or `—` when the file holds none. */
	readonly value: string;
	/** The line under the figure, such as `24.4% of the debt` or `At 2026-06-30`. */
	readonly note: string;
}

/** The figures above the ladder and the cash that its chart draws a line at. */
export interface LadderLead {
	readonly figures: readonly LeadFigure[];
	/** Cash and short-term investments at the fiscal year end, or `null` when the file holds neither. */
	readonly cash: number | null;
	/** Whether `cash` adds two amounts of the file. */
	readonly addsCash: boolean;
	/** The label of the cash line, such as `Cash $76.8B at 2026-06-30`. */
	readonly cashLabel: string;
}

/**
 * Returns the figures above card 5.1 at the end of the fiscal year at
 * `year`, the latest when left out: the debt due within one, three and five
 * years, each with its share of all the debt in the ladder, and the cash and
 * short-term investments on the same date. A bucket the company did not tag
 * counts as none. `card` is card 5.1 of `file` at `year`, built when left
 * out. Returns `null` when card 5.1 draws no ladder.
 */
export function ladderLead(
	file: CompanyFile,
	year: number = latestYear(file),
	card: CapitalCard | null = maturityLadderCard(file, year),
): LadderLead | null {
	const { annual } = file.financials;
	const period = annual.periods[year];
	if (card === null || period === undefined) return null;
	const due = card.data.series[0].points.map(({ value }) => value ?? 0);
	const total = due.reduce((sum, value) => sum + value, 0);
	const money = amountFormat(file.company.currency);
	const within = (years: number) => {
		const sum = due.slice(0, years).reduce((a, value) => a + value, 0);
		return {
			label: `Due within ${years === 1 ? "1 year" : `${years} years`}`,
			value: money(sum),
			note: total > 0 ? `${SHARE.format(sum / total)} of the debt` : "",
		};
	};
	const cashParts = ["CashAndEquivalents", "ShortTermInvestments"].map(
		(concept) => annual.line(concept)[year] ?? null,
	);
	const cash = cashParts.every((part) => part === null)
		? null
		: cashParts.reduce<number>((sum, part) => sum + (part ?? 0), 0);
	return {
		figures: [
			within(1),
			within(3),
			within(5),
			{
				label: "Cash and short-term investments",
				value: cash === null ? MISSING : money(cash),
				note: `At ${period.endsOn}`,
			},
		],
		cash,
		addsCash: cashParts.every((part) => part !== null),
		cashLabel: cash === null ? "" : `Cash ${money(cash)} at ${period.endsOn}`,
	};
}

/** A share of the ladder with one decimal, such as `24.4%`. */
const SHARE = new Intl.NumberFormat("en-US", {
	style: "percent",
	minimumFractionDigits: 1,
	maximumFractionDigits: 1,
});

/** What card 5.4 counts, under its "?". */
export const COST_OF_DEBT_TEXT =
	"The interest expense of the year over the average of the debt at the start and at the end of the year. The debt is the long-term debt with the part due within a year. The interest expense is the line on the income statement. It holds the interest on the long-term debt, and also on short-term borrowings and finance leases. It leaves out the interest that the company adds to the cost of the assets it builds. So the rate can differ from the coupons of the bonds.";

/**
 * Returns card 5.4, the cost of debt of each fiscal year: the interest
 * expense over the average long-term debt with current maturities at the
 * start and at the end of the year. The rate is `null` in a year with no
 * fiscal year right before it, such as the first of the file. It is
 * also `null` when a value is missing, or when the interest expense or the
 * average debt is not above zero. The "Data" table adds the interest expense
 * and the debt.
 */
export function costOfDebtCard(file: CompanyFile): CapitalCard {
	const { annual } = file.financials;
	const span = periodSpan(annual.periods);
	const name = "Cost of debt";
	const interest = annual.line("InterestExpense");
	const debt = annual.line(TOTAL_DEBT.line);
	const amount = amountFormat(file.company.currency);
	return {
		number: "5.4",
		title: "Cost of Debt",
		caption: [span === "" ? "Fiscal years" : span, "% of average debt"].join(
			" · ",
		),
		label: span === "" ? name : `${name}, ${span}`,
		formatTick: formatPercentTick,
		data: {
			periods: annual.periods.map(toChartPeriod),
			series: [
				{
					key: "costOfDebt",
					name: "Interest over average debt",
					points: interest.map((value, index) => ({
						value: rateOnDebt(
							value,
							balanceAtStart(annual.periods, debt, index),
							debt[index] ?? null,
						),
					})),
					format: formatPercent,
				},
			],
		},
		tableSeries: [
			amountSeries("interestExpense", "Interest expense", interest, amount),
			amountSeries(TOTAL_DEBT.key, TOTAL_DEBT.name, debt, amount),
		],
	};
}

/** Returns `interest` over the average of `start` and `end`, or `null` when a value is missing, or when the interest or the average is not above zero. */
export function rateOnDebt(
	interest: number | null,
	start: number | null,
	end: number | null,
): number | null {
	return interest !== null && interest > 0
		? overAverage(interest, start, end)
		: null;
}

/**
 * Returns card 5.5, the operating income and the free cash flow of each
 * fiscal year, each as a multiple of the interest expense. A multiple is
 * `null` when a value is missing, or when the interest expense is not above
 * zero. The "Data" table adds the three amounts under the multiples.
 */
export function interestCoverageCard(file: CompanyFile): CapitalCard {
	const { annual } = file.financials;
	const span = periodSpan(annual.periods);
	const name = "Operating income and free cash flow over interest expense";
	const interest = annual.line("InterestExpense");
	const operating = annual.line("OperatingIncome");
	const cash = annual.metrics.freeCashFlow;
	const amount = amountFormat(file.company.currency);
	const multipleSeries = (
		key: string,
		label: string,
		values: readonly (number | null)[],
	) => ({
		key,
		name: label,
		points: values.map((value, index) => ({
			value: coverage(value, interest[index] ?? null),
		})),
		format: formatMultiple,
	});
	return {
		number: "5.5",
		title: "Interest Coverage",
		caption: [span === "" ? "Fiscal years" : span, "× interest expense"].join(
			" · ",
		),
		label: span === "" ? name : `${name}, ${span}`,
		formatTick: (value) => `${value}×`.replace("-", "−"),
		data: {
			periods: annual.periods.map(toChartPeriod),
			series: [
				multipleSeries(
					"operatingCoverage",
					"Operating income over interest",
					operating,
				),
				multipleSeries("cashCoverage", "Free cash flow over interest", cash),
			],
		},
		tableSeries: [
			amountSeries("operatingIncome", "Operating income", operating, amount),
			amountSeries("freeCashFlow", "Free cash flow", cash, amount),
			amountSeries("interestExpense", "Interest expense", interest, amount),
		],
	};
}

/** Returns a row of amounts for the "Data" table of a card. */
function amountSeries(
	key: string,
	name: string,
	values: readonly (number | null)[],
	format: (value: number) => string,
) {
	return { key, name, points: values.map((value) => ({ value })), format };
}

/** Returns `cash` over `interest`, or `null` when a value is missing or the interest is not above zero. */
export function coverage(
	cash: number | null,
	interest: number | null,
): number | null {
	if (cash === null || interest === null || interest <= 0) return null;
	return cash / interest;
}

/** Writes a multiple with one decimal and a true minus, such as `12.3×` or `−0.4×`. */
export function formatMultiple(value: number): string {
	return `${value.toFixed(1)}×`.replace("-", "−");
}
