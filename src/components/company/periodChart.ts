import type { ChartPeriod, ChartSeries, ChartSeriesProps } from "./ChartCard";

/** The chart colors in the order of DESIGN.md §3 "Chart colors". */
const CHART_COLORS = [
	"var(--chart-1)",
	"var(--chart-2)",
	"var(--chart-3)",
	"var(--chart-4)",
	"var(--chart-5)",
] as const;

/** A quarter label, such as `Q3 FY2025`. The second group is the fiscal year. */
const QUARTER_LABEL = /^Q[1-4] (FY\d{4})$/;

/**
 * Returns the color of the series at `index` in the legend. The sixth series
 * and later take `chart-5`, the color of the "Other" group of DESIGN.md §3.
 */
export function seriesColor(index: number): string {
	return CHART_COLORS[Math.min(index, CHART_COLORS.length - 1)];
}

/**
 * Returns the periods and the points of every series, oldest period first.
 * A chart takes its periods in any order, and draws them by their end date.
 */
export function oldestFirst({
	periods,
	series,
}: ChartSeriesProps): ChartSeriesProps {
	const order = periods
		.map((period, index) => ({ period, index }))
		.sort((a, b) => a.period.end.localeCompare(b.period.end));
	return {
		periods: order.map(({ period }) => period),
		series: series.map((one) => ({
			...one,
			points: order.map(({ index }) => one.points[index] ?? { value: null }),
		})),
	};
}

/** Returns `true` when a point of any series is derived and has a value. */
export function hasDerived(series: readonly ChartSeries[]): boolean {
	return series.some(({ points }) =>
		points.some((point) => point.derived === true && point.value !== null),
	);
}

/** Where one part of a stacked bar sits, in the unit of the values. */
export interface StackPart {
	/** The end of the part nearer the zero line. */
	readonly base: number;
	/** The end of the part away from the zero line, its data end. */
	readonly top: number;
	/** `true` when the part sits on the zero line, so no part lies between it and zero. */
	readonly onZeroLine: boolean;
}

/**
 * Stacks the parts of one period, in the order of the legend. A positive part
 * stacks up from the zero line, and a negative part stacks down from it. So a
 * loss always draws below the zero line, whatever its place in the legend.
 * A missing value is `null` and takes no part. Recharts stacks the bars with
 * `stackOffset="sign"` by the same rule, and the bar marks read this result
 * to place the 2 px gap between parts.
 */
export function stackParts(
	values: readonly (number | null)[],
): (StackPart | null)[] {
	let above = 0;
	let below = 0;
	return values.map((value) => {
		if (value === null) return null;
		if (value >= 0) {
			const part = { base: above, top: above + value, onZeroLine: above === 0 };
			above += value;
			return part;
		}
		const part = { base: below, top: below + value, onZeroLine: below === 0 };
		below += value;
		return part;
	});
}

/** One row of the tooltip: a series and its value in the period. */
export interface TooltipRow {
	readonly key: string;
	readonly name: string;
	/** The color of the short line before the name, a CSS color. */
	readonly color: string;
	/** The written value, or `null` for a missing value. */
	readonly text: string | null;
	readonly derived: boolean;
}

/**
 * Returns the tooltip rows of the period at `index`, one row per series in
 * the order of the legend. A missing value gives `text: null`.
 */
export function tooltipRows(
	series: readonly ChartSeries[],
	index: number,
): TooltipRow[] {
	return series.map(({ key, name, points, format }, seriesIndex) => {
		const point = points[index];
		const missing = point === undefined || point.value === null;
		return {
			key,
			name,
			color: seriesColor(seriesIndex),
			text: missing ? null : format(point.value as number),
			derived: !missing && point.derived === true,
		};
	});
}

/**
 * Returns the period labels that the axis prints. A quarterly axis prints one
 * label per fiscal year, at the latest quarter of that year in the chart. An
 * axis of fiscal years prints every label and lets Recharts thin them.
 */
export function axisLabels(periods: readonly ChartPeriod[]): string[] {
	const quarters = periods.map(({ label }) => QUARTER_LABEL.exec(label));
	if (quarters.some((match) => match === null)) {
		return periods.map(({ label }) => label);
	}
	const latestOfYear = new Map<string, string>();
	for (const match of quarters) {
		if (match !== null) latestOfYear.set(match[1], match[0]);
	}
	return [...latestOfYear.values()];
}

/** The steps of a value axis, before the power of ten: 1, 2, and 5. */
const NICE_STEPS = [1, 2, 5, 10] as const;

/**
 * Returns about `count` round value ticks that span `low` and `high` and
 * always hold zero (DESIGN.md §3 "Bars start at zero"). A step is 1, 2, or 5
 * times a power of ten, so the ticks read as round numbers, such as `0`,
 * `100B`, `200B`. With no values the ticks span `0` to `1`.
 */
export function valueTicks(low: number, high: number, count = 4): number[] {
	const from = Math.min(0, low);
	const to = Math.max(0, high);
	if (from === to) return [0, 1];
	const rough = (to - from) / count;
	const power = 10 ** Math.floor(Math.log10(rough));
	const step = (NICE_STEPS.find((nice) => nice * power >= rough) ?? 10) * power;
	const first = Math.floor(from / step);
	const last = Math.ceil(to / step);
	return Array.from({ length: last - first + 1 }, (_, index) =>
		// Rounds away the float error of `step * n`, such as 0.30000000000000004.
		Number(((first + index) * step).toPrecision(12)),
	);
}

/**
 * Returns the lowest and the highest end of the bars, so the value axis
 * spans every bar. A stacked chart reads the ends of its stacks.
 */
export function valueExtent(
	values: readonly (readonly (number | null)[])[],
	stacked: boolean,
): { low: number; high: number } {
	const ends = values.flatMap((period) =>
		stacked
			? stackParts(period).flatMap((part) => (part ? [part.top] : []))
			: period.filter((value) => value !== null),
	);
	return { low: Math.min(0, ...ends), high: Math.max(0, ...ends) };
}
