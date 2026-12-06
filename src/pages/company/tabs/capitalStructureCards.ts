import type {
	ChartPeriod,
	ChartSeriesProps,
} from "../../../components/company/ChartCard";
import type { CompanyFile } from "../../../lib/company/companyFile";
import {
	amountFormat,
	lineSeries,
	periodSpan,
	toChartPeriod,
	toChartSeries,
} from "./chartSeries";

/**
 * Returns the line that card 5.1 shows when the latest fiscal year has no
 * debt maturities, such as `The company tagged no debt maturities at the end
 * of FY2026.` A file with no fiscal year gets a line that says so.
 */
export function noLadderLine(file: CompanyFile): string {
	const latest = file.financials.annual.periods.at(-1);
	return latest === undefined
		? "The company file holds no fiscal year."
		: `The company tagged no debt maturities at the end of ${latest.label}.`;
}

/** The number and the title of card 5.1, with or without a ladder. */
export const LADDER_HEADING = {
	number: "5.1",
	title: "Debt Maturity Ladder",
} as const;

/**
 * The end of the bucket of debt due after year five. That bucket has no last
 * day, so it takes the last date that an ISO date can name. The date sorts
 * the bucket after the five years.
 */
const OPEN_END = "9999-12-31";

/** One bucket of the debt maturity ladder: a line of the file and its column. */
interface MaturityBucket {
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
	{ concept: "DebtDueInYearFive", label: "Y5", years: 5 },
	{ concept: "DebtDueAfterYearFive", label: "Later", years: null },
];

/** One chart card of Capital structure, ready to draw. */
export interface CapitalCard {
	/** The number of the card, such as `5.1`. */
	readonly number: string;
	readonly title: string;
	/** Names the date or the periods, and the currency, such as `At the end of FY2026, on 2026-09-26 · USD`. */
	readonly caption: string;
	/** Names the chart for a screen reader. */
	readonly label: string;
	/** The columns and the series that the chart draws. */
	readonly data: ChartSeriesProps;
	/** Writes a value tick, such as `10×`. `undefined` leaves the chart its compact number. */
	readonly formatTick?: (value: number) => string;
	/** The rows that the "Data" table adds under the series of the chart, such as the amounts of a ratio. */
	readonly tableSeries?: ChartSeriesProps["series"];
}

/**
 * Returns card 5.1, the debt that falls due in each of the next five years
 * and after them, as of the latest fiscal year end of the file. Each bucket
 * is one column. A bucket that the company did not tag is `null`, so it draws
 * no bar. Returns `null` when the latest fiscal year has no bucket at all.
 */
export function maturityLadderCard(file: CompanyFile): CapitalCard | null {
	const { annual } = file.financials;
	const latest = annual.periods.length - 1;
	const period = annual.periods[latest];
	if (period === undefined) return null;
	const values = BUCKETS.map(
		({ concept }) => annual.line(concept)[latest] ?? null,
	);
	if (values.every((value) => value === null)) return null;
	const { currency } = file.company;
	return {
		...LADDER_HEADING,
		caption: `At the end of ${period.label}, on ${period.endsOn} · ${currency}`,
		label: `Debt due by year, at the end of ${period.label}`,
		data: {
			periods: BUCKETS.map((bucket) => bucketColumn(bucket, period.endsOn)),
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
 * Returns the column of `bucket` for a ladder at the fiscal year end
 * `yearEnd`. The column ends `bucket.years` years after `yearEnd`, so the
 * columns sort nearest first.
 */
function bucketColumn(bucket: MaturityBucket, yearEnd: string): ChartPeriod {
	if (bucket.years === null) return { label: bucket.label, end: OPEN_END };
	const end = new Date(`${yearEnd}T00:00:00Z`);
	end.setUTCFullYear(end.getUTCFullYear() + bucket.years);
	return { label: bucket.label, end: end.toISOString().slice(0, 10) };
}

/**
 * Returns card 5.2, the long-term debt with its current maturities at each
 * fiscal year end of the file. A year without the line draws no bar.
 */
export function longTermDebtCard(file: CompanyFile): CapitalCard {
	const { annual } = file.financials;
	const span = periodSpan(annual.periods);
	const name = "Long-term debt with current maturities";
	const series = toChartSeries(
		annual,
		"annual",
		lineSeries(
			"longTermDebtIncludingCurrentMaturities",
			name,
			"LongTermDebtIncludingCurrentMaturities",
		),
		amountFormat(file.company.currency),
	);
	return {
		number: "5.2",
		title: "Long-Term Debt",
		caption: [
			span === ""
				? "At each fiscal year end"
				: `At each fiscal year end, ${span}`,
			file.company.currency,
		].join(" · "),
		label: span === "" ? name : `${name}, ${span}`,
		data: { periods: annual.periods.map(toChartPeriod), series: [series] },
	};
}

/**
 * Returns card 5.4, the interest expense of each fiscal year of the file. A
 * year in which the company did not tag the line draws no bar.
 */
export function interestExpenseCard(file: CompanyFile): CapitalCard {
	const { annual } = file.financials;
	const span = periodSpan(annual.periods);
	const name = "Interest expense";
	return {
		number: "5.4",
		title: "Interest Expense",
		caption: [
			span === "" ? "Each fiscal year" : `Each fiscal year, ${span}`,
			file.company.currency,
		].join(" · "),
		label: span === "" ? name : `${name}, ${span}`,
		data: {
			periods: annual.periods.map(toChartPeriod),
			series: [
				toChartSeries(
					annual,
					"annual",
					lineSeries("interestExpense", name, "InterestExpense"),
					amountFormat(file.company.currency),
				),
			],
		},
	};
}

/**
 * Returns card 5.5, the free cash flow of each fiscal year as a multiple of
 * its interest expense. The multiple is `null` when either value is missing,
 * or when the interest expense is not above zero. The "Data" table adds both
 * amounts under the multiple.
 */
export function interestCoverageCard(file: CompanyFile): CapitalCard {
	const { annual } = file.financials;
	const span = periodSpan(annual.periods);
	const name = "Free cash flow over interest expense";
	const interest = annual.line("InterestExpense");
	const amount = amountFormat(file.company.currency);
	const amountSeries = (
		key: string,
		label: string,
		values: readonly (number | null)[],
	) => ({
		key,
		name: label,
		points: values.map((value) => ({ value })),
		format: amount,
	});
	return {
		number: "5.5",
		title: "Free Cash Flow Over Interest Expense",
		caption: [
			span === "" ? "Each fiscal year" : `Each fiscal year, ${span}`,
			"times the interest expense",
		].join(" · "),
		label: span === "" ? name : `${name}, ${span}`,
		formatTick: (value) => `${value}×`,
		data: {
			periods: annual.periods.map(toChartPeriod),
			series: [
				{
					key: "interestCoverage",
					name: "Free cash flow over interest",
					points: annual.metrics.freeCashFlow.map((cash, index) => ({
						value: coverage(cash, interest[index] ?? null),
					})),
					format: formatMultiple,
				},
			],
		},
		tableSeries: [
			amountSeries(
				"freeCashFlow",
				"Free cash flow",
				annual.metrics.freeCashFlow,
			),
			amountSeries("interestExpense", "Interest expense", interest),
		],
	};
}

/** Returns `cash` over `interest`, or `null` when a value is missing or the interest is not above zero. */
function coverage(cash: number | null, interest: number | null): number | null {
	if (cash === null || interest === null || interest <= 0) return null;
	return cash / interest;
}

/** Writes a multiple with one decimal and a true minus, such as `12.3×` or `−0.4×`. */
export function formatMultiple(value: number): string {
	return `${value.toFixed(1)}×`.replace("-", "−");
}
