import type {
	ChartPeriod,
	ChartSeries,
	ChartSeriesProps,
} from "@/components/company/ChartCard";
import { formatInUnit } from "@/components/company/format";
import { valueTicks } from "@/components/company/periodChart";
import type { SeriesPoint } from "@/lib/sideBySide/series";
import type { SideBySidePeriod, SideBySideScale } from "@/lib/sideBySide/url";

/** The class of the hit area of a line, followed by `-` and the index of its line. */
export const HIT_LINE = "hit-line";

/** Selects the hit area of any line. */
export const HIT_LINE_SELECTOR = `[class*="${HIT_LINE}-"]`;

/** Matches the class of a hit area and captures the index of its line. */
const HIT_LINE_CLASS = new RegExp(`(?:^|\\s)${HIT_LINE}-(\\d+)(?:\\s|$)`);

/** One day, in ms. */
const DAY = 86_400_000;

/**
 * How many days a quarter of a 52/53-week calendar can end after the month
 * end it stands for, such as Apple's quarter that ends on 1 July for June.
 */
const WEEK_DRIFT_DAYS = 7;

/**
 * Half the longest period, in days: half of a 53-week fiscal year and half of
 * a 14-week quarter. A calendar of 52 and 53 weeks can make a period that
 * long, and its points still reach the pointer from the middle of the period.
 */
const HALF_PERIOD_DAYS: Readonly<Record<SideBySidePeriod, number>> = {
	annual: 185.5,
	quarterly: 49,
};

const MONTHS = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
] as const;

/** One company of the comparison chart: its slot, its names, and the points of one metric. */
export interface ComparisonLine {
	/** The main ticker. It is unique in the chart, and keys each line. */
	readonly ticker: string;
	/** The name in the readout strip, the tooltip, and the table, such as `Apple`. */
	readonly name: string;
	/** The color slot, `1` to `5`. Slot n draws in `chart-n` (ADR 0007). */
	readonly slot: number;
	/** The month in which the fiscal year ends, `1` to `12`, or `null` when the file names none. */
	readonly fiscalYearEndMonth: number | null;
	/** One point per period, oldest first. Each point sits on the day its period ends. */
	readonly points: readonly SeriesPoint[];
	/** Writes a value, such as `$391.0B`. */
	readonly format: (value: number) => string;
}

/** Writes an amount, such as `$391.0B`, or `391.0B EUR` in another currency. */
export function formatAmount(value: number, currency: string): string {
	return currency === "USD"
		? formatInUnit(value, "usd")
		: `${formatInUnit(value, "shares")} ${currency}`;
}

/** Returns the color of a slot: slot n takes `chart-n`. */
export function slotColor(slot: number): string {
	return `var(--chart-${slot})`;
}

/** Returns an ISO date, such as `2025-09-27`, as ms since the epoch at midnight UTC. */
export function dayOf(isoDate: string): number {
	return Date.parse(`${isoDate}T00:00:00Z`);
}

/**
 * Returns the index of the period whose end lies nearest `at`, or `null` when
 * no end lies within half a period of it. A tie takes the earlier period.
 *
 * @param ends - The ends of the periods as ISO dates, oldest first.
 * @param at - The time under the pointer, in ms since the epoch.
 * @param period - The length of the periods, which sets half a period.
 */
export function nearestPeriod(
	ends: readonly string[],
	at: number,
	period: SideBySidePeriod,
): number | null {
	let nearest: number | null = null;
	let nearestDistance = HALF_PERIOD_DAYS[period] * DAY;
	ends.forEach((end, index) => {
		const distance = Math.abs(dayOf(end) - at);
		// A later period of the same distance does not replace the earlier one.
		if (
			distance < nearestDistance ||
			(nearest === null && distance === nearestDistance)
		) {
			nearest = index;
			nearestDistance = distance;
		}
	});
	return nearest;
}

/** One point as the chart draws it: `value` is `null` where the line breaks. */
export interface DrawnPoint {
	/** The end of the period, in ms since the epoch. */
	readonly time: number;
	/** The value, or `null` for a missing value or a value the log scale leaves out. */
	readonly value: number | null;
}

/**
 * Returns the points of each line as the chart draws them. On the log scale
 * a value of 0 or less becomes `null`, so the line breaks there.
 */
export function drawnPoints(
	lines: readonly ComparisonLine[],
	scale: SideBySideScale,
): DrawnPoint[][] {
	return lines.map(({ points }) =>
		points.map(({ periodEnd, value }) => ({
			time: dayOf(periodEnd),
			value: scale === "log" && value !== null && value <= 0 ? null : value,
		})),
	);
}

/**
 * Returns the index of each drawn value with no drawn value next to it. Such a
 * value draws no segment, so the chart marks it.
 */
export function lonePoints(points: readonly DrawnPoint[]): number[] {
	return points.flatMap(({ value }, index) =>
		value !== null &&
		(points[index - 1]?.value ?? null) === null &&
		(points[index + 1]?.value ?? null) === null
			? [index]
			: [],
	);
}

/** Returns the period end of every line once, oldest first, in ms. The keyboard steps through them. */
export function periodStops(
	drawn: readonly (readonly DrawnPoint[])[],
): number[] {
	return [...new Set(drawn.flat().map(({ time }) => time))].sort(
		(a, b) => a - b,
	);
}

/**
 * Returns the stop `by` steps from the stop nearest `at`, held to the first
 * and the last stop. With no `at`, one step forward gives the first stop.
 * With no stops, it returns `null`.
 */
export function stepStop(
	stops: readonly number[],
	at: number | null,
	by: number,
): number | null {
	if (stops.length === 0) return null;
	let current = -1;
	if (at !== null) {
		current = 0;
		stops.forEach((stop, index) => {
			if (Math.abs(stop - at) < Math.abs(stops[current] - at)) current = index;
		});
	}
	return stops[Math.min(stops.length - 1, Math.max(0, current + by))];
}

/**
 * Returns, per line in slot order, the period that the tooltip names at `at`
 * (see {@link nearestPeriod}). A line with no period near `at` takes none.
 */
export function pickPeriods(
	lines: readonly ComparisonLine[],
	at: number,
	period: SideBySidePeriod,
): { line: number; index: number }[] {
	return lines.flatMap(({ points }, line) => {
		const index = nearestPeriod(
			points.map(({ periodEnd }) => periodEnd),
			at,
			period,
		);
		return index === null ? [] : [{ line, index }];
	});
}

/**
 * Returns the ticks of the value axis. The log scale spans the drawn values
 * (see {@link logTicks}), and spans 1 to 10 with none. The linear scale holds
 * zero (see `valueTicks`).
 */
export function valueAxisTicks(
	drawn: readonly (readonly DrawnPoint[])[],
	scale: SideBySideScale,
): number[] {
	const values = drawn
		.flat()
		.flatMap(({ value }) => (value === null ? [] : [value]));
	if (scale === "linear") {
		return valueTicks(Math.min(0, ...values), Math.max(0, ...values));
	}
	return values.length === 0
		? [1, 10]
		: logTicks(Math.min(...values), Math.max(...values));
}

/** Returns the ticks of a date axis: 1 January of each year from `from` to `to`, in ms. */
export function yearTicks(from: number, to: number): number[] {
	const ticks: number[] = [];
	for (
		let year = new Date(from).getUTCFullYear();
		Date.UTC(year, 0, 1) <= to;
		year += 1
	) {
		if (Date.UTC(year, 0, 1) >= from) ticks.push(Date.UTC(year, 0, 1));
	}
	return ticks;
}

/** The most ticks of a log axis at 1, 2, and 5 times a power of ten. */
const MAX_LOG_TICKS = 7;

/**
 * Returns the ticks of a log axis that span `low` and `high`, both above 0.
 * The ticks are 1, 2, and 5 times a power of ten, from the highest tick at or
 * below `low` to the lowest tick at or above `high`, and at least two. When that makes more
 * than seven ticks, the axis keeps the powers of ten alone.
 */
export function logTicks(low: number, high: number): number[] {
	const ticks = ticksAt([1, 2, 5], low, high);
	return ticks.length <= MAX_LOG_TICKS ? ticks : ticksAt([1], low, high);
}

function ticksAt(
	steps: readonly number[],
	low: number,
	high: number,
): number[] {
	const ticks: number[] = [];
	for (
		let power = Math.floor(Math.log10(low));
		power <= Math.ceil(Math.log10(high));
		power += 1
	) {
		for (const step of steps) {
			// Rounds away the float error of `step * 10 ** power`, such as 2.0000000000000004.
			ticks.push(Number((step * 10 ** power).toPrecision(12)));
		}
	}
	const first = ticks.filter((tick) => tick <= low).length - 1;
	// A span of one value still takes two ticks, so the axis has a range.
	const last = Math.max(
		first + 1,
		ticks.findIndex((tick) => tick >= high),
	);
	return ticks.slice(first, last + 1);
}

/** A point that the log scale leaves out: a value of 0 or less. */
export interface LeftOutPoint {
	readonly name: string;
	readonly periodEnd: string;
}

/** Returns the points of every line that the log scale leaves out, in the order of the lines. */
export function leftOutOnLog(lines: readonly ComparisonLine[]): LeftOutPoint[] {
	return lines.flatMap(({ name, points }) =>
		points.flatMap(({ periodEnd, value }) =>
			value !== null && value <= 0 ? [{ name, periodEnd }] : [],
		),
	);
}

/** A run of missing values inside one line, named by its first and its last period. */
export interface ValueGap {
	readonly name: string;
	/** The label of the first missing period, such as `Q2 2022` (see {@link periodColumn}). */
	readonly from: string;
	/** The label of the last missing period. It equals `from` for a gap of one period. */
	readonly to: string;
}

/**
 * Returns each run of missing values that breaks a line, in the order of the
 * lines. A missing value is a point whose value is `null`. A period with no
 * point names no gap. A missing value before the first value or after the
 * last one breaks no line, so it is left out. A value of 0 or less is a value,
 * not a gap.
 */
export function gapsInLines(
	lines: readonly ComparisonLine[],
	period: SideBySidePeriod,
): ValueGap[] {
	return lines.flatMap(({ name, points }) => {
		const label = (index: number) =>
			periodColumn(points[index].periodEnd, period).label;
		const valued = points.flatMap(({ value }, index) =>
			value === null ? [] : [index],
		);
		const gaps: ValueGap[] = [];
		valued.slice(1).forEach((index, position) => {
			const previous = valued[position];
			if (index - previous > 1) {
				gaps.push({ name, from: label(previous + 1), to: label(index - 1) });
			}
		});
		return gaps;
	});
}

/**
 * Returns the column of a period that ends on `end`: its calendar year, or the
 * calendar quarter it stands for. It moves the end of a quarter back 7 days
 * before it picks the quarter, so Apple's quarter that ends on 1 July 2023
 * takes Q2 2023.
 */
export function periodColumn(
	end: string,
	period: SideBySidePeriod,
): ChartPeriod {
	const year = end.slice(0, 4);
	if (period === "annual") return { label: year, end: `${year}-12-31` };
	const standsFor = new Date(dayOf(end) - WEEK_DRIFT_DAYS * DAY);
	const quarterYear = standsFor.getUTCFullYear();
	const quarter = Math.floor(standsFor.getUTCMonth() / 3) + 1;
	const lastMonth = String(quarter * 3).padStart(2, "0");
	return {
		label: `Q${quarter} ${quarterYear}`,
		end: `${quarterYear}-${lastMonth}-28`,
	};
}

/**
 * Builds the "Data" table of the chart for `ChartCard`. It has one column per
 * calendar year in which a fiscal year ends, or per calendar quarter in which
 * a quarter ends (see {@link periodColumn}). Each row names the company and
 * the month its fiscal year ends, such as `NVIDIA, ends January`. Two periods
 * of one company in one column keep the later one.
 */
export function comparisonTable(
	lines: readonly ComparisonLine[],
	period: SideBySidePeriod,
): ChartSeriesProps {
	const columnOf = (end: string) => periodColumn(end, period);
	const columns = new Map<string, ChartPeriod>();
	for (const { points } of lines) {
		for (const { periodEnd } of points) {
			const column = columnOf(periodEnd);
			columns.set(column.label, column);
		}
	}
	const periods = [...columns.values()];
	const series = lines.map(
		({ ticker, name, fiscalYearEndMonth, points, format }): ChartSeries => {
			const byColumn = new Map(
				points.map(({ periodEnd, value }) => [
					columnOf(periodEnd).label,
					value,
				]),
			);
			return {
				key: ticker,
				name:
					fiscalYearEndMonth === null
						? name
						: `${name}, ends ${MONTHS[fiscalYearEndMonth - 1]}`,
				points: periods.map(({ label }) => ({
					value: byColumn.get(label) ?? null,
				})),
				format,
			};
		},
	);
	return { periods, series };
}

/**
 * An element of the plot under a click: the class of its hit line, if any,
 * and its distance from the click.
 */
export interface HitCandidate {
	/** The class of the hit line that holds the element, `${HIT_LINE}-<slot>` such as `hit-line-2`, or `null`. */
	readonly className: string | null;
	/** The distance from the click to the line, in px. */
	readonly distance: number;
}

/**
 * Returns the slot of the nearest line among the candidates that name a hit
 * line, or `null` when none does.
 */
export function nearestHitLine(
	candidates: readonly HitCandidate[],
): number | null {
	let nearest: number | null = null;
	let nearestDistance = Number.POSITIVE_INFINITY;
	for (const { className, distance } of candidates) {
		const match = className?.match(HIT_LINE_CLASS);
		if (match && distance < nearestDistance) {
			nearest = Number(match[1]);
			nearestDistance = distance;
		}
	}
	return nearest;
}

/** Returns the distance from (`x`, `y`) to the nearest of `points`, or infinity when there are none. */
export function shortestDistance(
	points: readonly { readonly x: number; readonly y: number }[],
	x: number,
	y: number,
): number {
	return points.reduce(
		(nearest, point) => Math.min(nearest, Math.hypot(point.x - x, point.y - y)),
		Number.POSITIVE_INFINITY,
	);
}
