import type { CompanyFile, FinancialsBlock } from "../company/companyFile";
import type { IsoDate, Nullable } from "../company/types";
import type { SideBySideMetric, SideBySidePeriod } from "./url";

/** A metric that Side by Side reads: the six of the metric strip, and the revenue growth of the table. */
export type ComparisonMetric = SideBySideMetric | "revenue-growth";

/** The value of one metric at the end of one period. `null` is a missing value. */
export interface SeriesPoint {
	readonly periodEnd: IsoDate;
	readonly value: Nullable<number>;
}

/** The series of every {@link ComparisonMetric} for one length of period, oldest period first. */
export type MetricSeries = Readonly<
	Record<ComparisonMetric, readonly SeriesPoint[]>
>;

/** One company of Side by Side, with its series inside the range window. */
export interface ComparisonCompany {
	/** The main ticker, such as `GOOGL`. */
	readonly ticker: string;
	/** The name as filed, such as `ALPHABET INC.`. */
	readonly name: string;
	/** The currency of every amount, such as `USD`. */
	readonly currency: string;
	/** The month in which the fiscal year ends, `1` to `12`. */
	readonly fiscalYearEndMonth: Nullable<number>;
	/** The day of the gold build that wrote the file. */
	readonly asOf: IsoDate;
	/** The series of each metric, for the annual and for the quarterly view. */
	readonly series: Readonly<Record<SideBySidePeriod, MetricSeries>>;
}

/**
 * How many calendar years the range window of each length of period reaches
 * back from the year of `as_of` (DESIGN.md §9, "Data").
 */
const WINDOW_YEARS: Readonly<Record<SideBySidePeriod, number>> = {
	annual: 10,
	quarterly: 5,
};

/** Reads the values of one metric from a block of the company file. */
const METRIC_VALUES: Readonly<
	Record<
		ComparisonMetric,
		(block: FinancialsBlock) => readonly Nullable<number>[]
	>
> = {
	revenue: (block) => block.line("Revenue"),
	"operating-income": (block) => block.line("OperatingIncome"),
	"net-income": (block) => block.line("NetIncome"),
	"capital-expenditures": (block) => block.line("CapitalExpenditures"),
	"free-cash-flow": (block) => block.metrics.freeCashFlow,
	"operating-margin": (block) => block.metrics.operatingMargin,
	"revenue-growth": (block) => block.metrics.revenueGrowth,
};

/**
 * Maps the company file of one company to the series of Side by Side. Each
 * series keeps the periods that end on or after the start of the range
 * window: 1 January ten years before the year of `as_of` for the annual
 * view, five years before for the quarterly view.
 *
 * @param requestedTicker - The ticker that loaded the file. It names the
 * company when the file lists no ticker.
 */
export function toComparisonCompany(
	file: CompanyFile,
	requestedTicker: string,
): ComparisonCompany {
	const { company, financials } = file;
	return {
		ticker: company.tickers[0] ?? requestedTicker,
		name: company.name,
		currency: company.currency,
		fiscalYearEndMonth: company.fiscalYearEndMonth,
		asOf: company.asOf,
		series: {
			annual: toMetricSeries(
				financials.annual,
				windowStart(company.asOf, "annual"),
			),
			quarterly: toMetricSeries(
				financials.quarterly,
				windowStart(company.asOf, "quarterly"),
			),
		},
	};
}

/**
 * Returns the first day of the range window of `period`, such as
 * `2016-01-01` for the annual view with `as_of` in 2026.
 */
export function windowStart(asOf: IsoDate, period: SideBySidePeriod): string {
	const year = Number(asOf.slice(0, 4)) - WINDOW_YEARS[period];
	return `${String(year).padStart(4, "0")}-01-01`;
}

function toMetricSeries(block: FinancialsBlock, start: string): MetricSeries {
	const inWindow = block.periods.flatMap((period, index) =>
		period.endsOn >= start ? [{ periodEnd: period.endsOn, index }] : [],
	);
	const series = (metric: ComparisonMetric): readonly SeriesPoint[] => {
		const values = METRIC_VALUES[metric](block);
		return inWindow.map(({ periodEnd, index }) => ({
			periodEnd,
			value: values[index],
		}));
	};
	return {
		revenue: series("revenue"),
		"operating-income": series("operating-income"),
		"net-income": series("net-income"),
		"capital-expenditures": series("capital-expenditures"),
		"free-cash-flow": series("free-cash-flow"),
		"operating-margin": series("operating-margin"),
		"revenue-growth": series("revenue-growth"),
	};
}
