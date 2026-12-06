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
import type { PeriodView } from "../../../lib/company/tabs";

/** A quarterly chart shows the latest 20 quarters, five fiscal years (DESIGN.md §8 "The period window"). */
export const QUARTER_WINDOW = 20;

/** One series of a chart: a line or a metric of the file, and the lines that its value reads. */
export type SeriesSource = {
	readonly key: string;
	readonly name: string;
	/** The lines whose derived quarters make a value of the series derived. */
	readonly reads: readonly string[];
} & ({ readonly line: string } | { readonly metric: keyof FinancialMetrics });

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
export function periodSpan(periods: readonly FiscalPeriod[]): string {
	const first = periods[0];
	const last = periods[periods.length - 1];
	if (first === undefined || last === undefined) return "";
	return first === last ? first.label : `${first.label} to ${last.label}`;
}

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
export function formatPercent(value: number): string {
	return formatInUnit(value, "percent");
}

/** Writes a value tick of a ratio as a percent with a true minus, such as `−10%` or `0.5%`. */
export function formatPercentTick(value: number): string {
	// Rounds away the float error of `value * 100`, such as 0.5000000000000001.
	return `${Number((value * 100).toPrecision(12))}%`.replace("-", "−");
}
