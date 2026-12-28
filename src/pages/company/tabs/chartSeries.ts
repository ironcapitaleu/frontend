import type {
	ChartPeriod,
	ChartSeries,
} from "../../../components/company/ChartCard";
import { formatInUnit } from "../../../components/company/format";
import type {
	FinancialMetrics,
	FinancialsBlock,
	FiscalPeriod,
} from "../../../lib/company/companyFile";
import { derivedQuarters } from "../../../lib/company/derivedQuarters";
import { daysBetween } from "../../../lib/company/periodLabels";
import type { PeriodView } from "../../../lib/company/tabs";

/** A quarterly chart shows the latest 20 quarters, five fiscal years (DESIGN.md §8 "The period window"). */
export const QUARTER_WINDOW = 20;

/** The least and the most days of a period that covers a fiscal year, with room for a year of 53 weeks. */
export const YEAR_DAYS = { least: 350, most: 380 } as const;

/** One series of a chart: a line or a metric of the file, and the lines that its value reads. */
export type SeriesSource = {
	readonly key: string;
	readonly name: string;
	/** The lines whose derived quarters make a value of the series derived. */
	readonly reads: readonly string[];
} & ({ readonly line: string } | { readonly metric: keyof FinancialMetrics });

/** Whether a chart of `data` draws at least one value. */
export function hasValues({
	series,
}: {
	readonly series: readonly Pick<ChartSeries, "points">[];
}): boolean {
	return series.some(({ points }) =>
		points.some(({ value }) => value !== null),
	);
}

/** A series of one line of the file, whose value is derived where the line is. */
export function lineSeries(
	key: string,
	name: string,
	line: string,
): SeriesSource {
	return { key, name, line, reads: [line] };
}

/** On a phone, a chart of Financials shows the latest 5 fiscal years or 8 quarters (DESIGN.md §8 "The period window"). */
export const PHONE_WINDOW: Readonly<Record<PeriodView, number>> = {
	annual: 5,
	quarterly: 8,
};

/**
 * Returns the index of the first period that a chart of `view` shows: `0`
 * for the annual view, and the start of the latest {@link QUARTER_WINDOW}
 * quarters for the quarterly view. With `phone` set, the chart shows the
 * latest periods of {@link PHONE_WINDOW}.
 */
export function windowStart(
	block: FinancialsBlock,
	view: PeriodView,
	phone = false,
): number {
	const size = phone
		? PHONE_WINDOW[view]
		: view === "quarterly"
			? QUARTER_WINDOW
			: block.periods.length;
	return Math.max(0, block.periods.length - size);
}

/**
 * Returns the series of `source` from the period at `from`, the window of
 * `view` unless given. A quarterly value is derived when it rests on a
 * derived quarter of a line that it reads.
 */
export function toChartSeries(
	block: FinancialsBlock,
	view: PeriodView,
	source: SeriesSource,
	format: (value: number) => string,
	from = windowStart(block, view),
): ChartSeries {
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

/** Turns a fiscal period into the period of a chart. */
export function toChartPeriod({ label, endsOn }: FiscalPeriod): ChartPeriod {
	return { label, end: endsOn };
}

/** Names the periods of a chart, such as `FY2014 to FY2026`, or `""` when it has none. */
export function periodSpan(
	periods: readonly Pick<FiscalPeriod, "label">[],
): string {
	const first = periods[0];
	const last = periods[periods.length - 1];
	if (first === undefined || last === undefined) return "";
	return first === last ? first.label : `${first.label} to ${last.label}`;
}

/**
 * Returns the balance at the start of the fiscal year at `year`, which is the
 * balance at the end of the year before it. Returns `null` when no fiscal year
 * of `periods` ends one year earlier, such as after a move of the year end.
 */
export function balanceAtStart(
	periods: readonly FiscalPeriod[],
	balance: readonly (number | null)[],
	year: number,
): number | null {
	const before = periods[year - 1];
	const period = periods[year];
	if (before === undefined || period === undefined) return null;
	const days = daysBetween(before.endsOn, period.endsOn);
	return days >= YEAR_DAYS.least && days <= YEAR_DAYS.most
		? (balance[year - 1] ?? null)
		: null;
}

/**
 * Returns the `amount` of a year over the average of a balance at the
 * `start` and the `end` of the year, or `null` when a value is missing or the
 * average is not above zero.
 */
export function overAverage(
	amount: number | null,
	start: number | null,
	end: number | null,
): number | null {
	if (amount === null || start === null || end === null) return null;
	const average = (start + end) / 2;
	return average > 0 ? amount / average : null;
}

/** Subtracts `others` from a balance of each period. A missing value of `others` counts as zero. */
export function lessLines(
	balance: readonly (number | null)[],
	others: readonly (readonly (number | null)[])[],
): readonly (number | null)[] {
	return balance.map((value, index) =>
		value === null
			? null
			: others.reduce((rest, line) => rest - (line[index] ?? 0), value),
	);
}

/** Writes a share count in full, such as `14,532,259,000`. */
export const FULL_COUNT = new Intl.NumberFormat("en-US");

/** The caption of a card and the label that names its chart for a screen reader. */
export interface CardText {
	readonly caption: string;
	readonly label: string;
}

/**
 * Returns the caption and the screen reader label of a card over the periods
 * `span`. The caption joins the span and `unit`, such as
 * `FY2014 to FY2026 · USD`. The label joins `name` and the span, such as
 * `Diluted earnings per share, FY2014 to FY2026`. An empty span leaves the
 * unit and the name alone.
 */
export function cardText(span: string, name: string, unit: string): CardText {
	return {
		caption: [span, unit].filter((part) => part !== "").join(" · "),
		label: span === "" ? name : `${name}, ${span}`,
	};
}

// Deviation from AGENTS.md, "Codebase-Wide Propagation": the company tabs
// still import `amountFormat` from here, because open PRs change
// statementTable.ts and segmentCards.ts. Once they merge, move every import
// of `amountFormat` from "./chartSeries" to "@/components/screener/format",
// then delete this line.
export { amountFormat } from "@/components/screener/format";

/** Writes a ratio as a percent, such as `27.6%` for `0.276`. */
export function formatPercent(value: number): string {
	return formatInUnit(value, "percent");
}

/** Writes a value tick of a ratio as a percent with a true minus, such as `−10%` or `0.5%`. */
export function formatPercentTick(value: number): string {
	// Rounds away the float error of `value * 100`, such as 0.5000000000000001.
	return `${Number((value * 100).toPrecision(12))}%`.replace("-", "−");
}
