import { monthSpan } from "@/lib/company/periodLabels";
import type { IsoDate } from "@/lib/company/types";
import type {
	ChartPeriod,
	ChartPoint,
	ChartSeries,
	ChartSeriesProps,
} from "./ChartCard";

/** The chart colors in the order of DESIGN.md §3 "Chart colors". */
const CHART_COLORS = [
	"var(--chart-1)",
	"var(--chart-2)",
	"var(--chart-3)",
	"var(--chart-4)",
	"var(--chart-5)",
] as const;

/** The line that a chart with no value shows in place of its plot (DESIGN.md §3 "Gaps in the data"). */
export const NO_VALUES = "The company file holds no values for this chart.";

/** A quarter label, such as `Q3 FY2025`. The second group is the fiscal year. */
const QUARTER_LABEL = /^Q[1-4] (FY\d{4})$/;

/**
 * Returns the color of the series at `index` among all series of the chart,
 * also those that the legend leaves out. The fifth series and later take
 * `chart-5`, the color of the "Other" group of DESIGN.md §3.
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

/** Returns `true` when a point of the series has a value, so the chart draws a mark for it. */
export function hasValue({ points }: ChartSeries): boolean {
	return points.some(({ value }) => value !== null);
}

/** The series that a chart draws, and the place of each one among all its series. */
export interface DrawnSeries extends ChartSeriesProps {
	/** `places[i]` is the index of `series[i]` in the series that the chart got. */
	readonly places: readonly number[];
}

/**
 * Returns the periods oldest first, and the series that have a value in them.
 * A series without a value draws no mark, so the legend and the tooltip must
 * not name it. The color of a series comes from its place among all series,
 * so it stays when another series has no value.
 */
export function drawnSeries(data: ChartSeriesProps): DrawnSeries {
	const { periods, series } = oldestFirst(data);
	const places = series.flatMap((one, index) => (hasValue(one) ? [index] : []));
	return { periods, series: places.map((place) => series[place]), places };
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
 * to place the gap between parts.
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

/**
 * The least height of a mark other than zero, as a share of the plot height
 * (DESIGN.md §3 "Values of very different sizes").
 */
export const MIN_MARK_SHARE = 0.02;

/** The line under a chart in which a mark draws taller than its value. */
export const RAISED_NOTE = "Small parts draw taller than their value.";

/** The values that draw the marks of one period, and whether a mark draws taller than its value. */
export interface FlooredValues {
	readonly values: readonly (number | null)[];
	readonly raised: boolean;
}

/**
 * Raises each mark other than zero of one period to `floor`, in units of the
 * value axis (DESIGN.md §3 "Values of very different sizes"). In a stack, the
 * larger parts on the same side of the zero line give the room, each in
 * proportion to its excess over the floor, so each side keeps its total.
 * When a side lacks the room, its parts rise together to a floor each,
 * within `room`, and share that height equally. A single bar rises to the
 * floor within `room`, the extent of the axis on its side.
 */
export function flooredValues(
	values: readonly (number | null)[],
	floor: number,
	stacked: boolean,
	room: { readonly low: number; readonly high: number },
): FlooredValues {
	const drawn = stacked
		? stackedFloors(values, floor, room)
		: values.map((value) =>
				value === null || value === 0
					? value
					: Math.sign(value) *
						Math.max(
							Math.abs(value),
							Math.min(floor, value > 0 ? room.high : room.low),
						),
			);
	return {
		values: drawn,
		raised: drawn.some((value, index) => value !== values[index]),
	};
}

/** Floors the parts of a stack, the side above and the side below the zero line apart. */
function stackedFloors(
	values: readonly (number | null)[],
	floor: number,
	room: { readonly low: number; readonly high: number },
): (number | null)[] {
	const side = (sign: 1 | -1, extent: number) =>
		raiseToFloor(
			values.map((value) =>
				value !== null && Math.sign(value) === sign ? Math.abs(value) : 0,
			),
			floor,
			extent,
		);
	const above = side(1, room.high);
	const below = side(-1, room.low);
	return values.map((value, index) => {
		if (value === null || value === 0) return value;
		return value > 0 ? above[index] : -below[index];
	});
}

/**
 * Raises each size above zero to `floor` and takes the room from the sizes
 * above the floor, each in proportion to its excess, so the sizes keep their
 * sum. When the sizes lack the room, they rise together as a single bar
 * does, to a floor for each size within `extent`, and share that height
 * equally.
 */
function raiseToFloor(
	sizes: readonly number[],
	floor: number,
	extent: number,
): number[] {
	const sum = sizes.reduce((total, size) => total + size, 0);
	const raised = sizes.map((size) => (size > 0 ? Math.max(size, floor) : 0));
	const added = raised.reduce((total, size) => total + size, 0) - sum;
	if (added <= 0) return [...sizes];
	const excess = raised.map((size) => Math.max(size - floor, 0));
	const spare = excess.reduce((total, size) => total + size, 0);
	if (spare < added) {
		const count = sizes.filter((size) => size > 0).length;
		const share = Math.max(sum, Math.min(floor * count, extent)) / count;
		return sizes.map((size) => (size > 0 ? share : 0));
	}
	return raised.map((size, index) => size - (excess[index] / spare) * added);
}

/**
 * Writes the text after the label of a period. It is the `detail` of the period,
 * if there is one. Otherwise it names the months that the period covers, such as
 * `Oct 2024 – Sep 2025` for a fiscal year or `Oct – Dec 2024` for a quarter. A
 * label such as `Q1 FY2025` marks a quarter, and any other label a year.
 */
export function periodDetail({ label, end, detail }: ChartPeriod): string {
	return (
		detail ?? monthSpan(end as IsoDate, QUARTER_LABEL.test(label) ? 3 : 12)
	);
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
	/** A second figure after the value, such as `−553M shares`. */
	readonly detail?: string;
	/** `true` when the legend focus fades the series. Its value then takes `muted-foreground`. */
	readonly faded?: boolean;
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
			...(!missing && point.detail !== undefined && { detail: point.detail }),
		};
	});
}

/** The fiscal year at the end of a period label, such as `2025` in `Q3 FY2025`. */
const FISCAL_YEAR = /FY\d{2}(\d{2})$/;

/**
 * Returns the text that the axis prints for a period label: the fiscal year
 * with two digits, such as `FY25` for `FY2025` and for `Q4 FY2025`. A
 * quarterly axis prints one label per fiscal year, so the text names the
 * year alone. The tooltip and the "Data" table keep the full label.
 */
export function axisLabelText(label: string): string {
	const year = FISCAL_YEAR.exec(label);
	return year === null ? label : `FY${year[1]}`;
}

/**
 * How the period axis thins its labels when they do not all fit: every nth
 * label, with the latest period always printed, so the gaps stay even.
 */
export const PERIOD_INTERVAL = "equidistantPreserveEnd";

/** The least room between two period labels, in px. */
export const PERIOD_GAP = 16;

/**
 * Returns the end dates of the periods that the axis prints a label for. Two
 * periods can share a label, such as two share counts of one quarter, so a
 * label names no place on the axis. A quarterly axis prints one label per
 * fiscal year, at the latest period of that year in the chart. An axis of
 * fiscal years offers every period, and the axis thins them by
 * {@link PERIOD_INTERVAL}.
 */
export function axisEnds(periods: readonly ChartPeriod[]): string[] {
	const latestOfYear = new Map<string, string>();
	for (const { label, end } of periods) {
		const quarter = QUARTER_LABEL.exec(label);
		if (quarter === null) return periods.map((period) => period.end);
		latestOfYear.set(quarter[1], end);
	}
	return [...latestOfYear.values()];
}

/** Returns the text that the axis prints for the period that ends on `end` (see {@link axisLabelText}). */
export function axisEndText(
	periods: readonly ChartPeriod[],
	end: string,
): string {
	const period = periods.find((one) => one.end === end);
	return period === undefined ? "" : axisLabelText(period.label);
}

/** The steps of a value axis, before the power of ten: 1, 2, and 5. */
const NICE_STEPS = [1, 2, 5, 10] as const;

/**
 * Returns about `count` round value ticks that span `low` and `high` and hold
 * zero (DESIGN.md §3 "Bars start at zero"). With `holdsZero` set to `false`,
 * the ticks span the values alone, unless every value is the same. A step is
 * 1, 2, or 5 times a power of ten, so the ticks read as round numbers, such
 * as `0`, `100B`, `200B`. With no values the ticks span `0` to `1`.
 */
export function valueTicks(
	low: number,
	high: number,
	count = 4,
	holdsZero = true,
): number[] {
	const spansValues = !holdsZero && low < high;
	const from = spansValues ? low : Math.min(0, low);
	const to = spansValues ? high : Math.max(0, high);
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

/** The least width of a value axis, in px. Ticks of up to five characters fit in it. */
const MIN_VALUE_AXIS = 48;

/** The width of one character of a value tick, in px: 0.6 of the 12 px of the mono axis text, rounded up. */
const TICK_CHAR = 7.25;

/** The room that Recharts leaves between a value tick and the plot, in px. */
const TICK_GAP = 8;

/**
 * Returns the width of a value axis that shows each of its written `ticks` in
 * full, in px. Short ticks take 48 px, so the plots of most charts start at
 * the same place.
 */
export function valueAxisWidth(ticks: readonly string[]): number {
	const longest = Math.max(0, ...ticks.map((tick) => tick.length));
	return Math.max(MIN_VALUE_AXIS, Math.ceil(longest * TICK_CHAR + TICK_GAP));
}

/** The lowest and the highest value that a chart draws to scale. */
export interface ValueBounds {
	readonly low: number;
	readonly high: number;
}

/**
 * Returns the side of `bounds` that a value passes, or `null` for a value
 * within them, a missing value, or a chart without bounds.
 */
export function offScale(
	value: number | null,
	bounds: ValueBounds | null,
): "below" | "above" | null {
	if (value === null || bounds === null) return null;
	if (value < bounds.low) return "below";
	if (value > bounds.high) return "above";
	return null;
}

/** Returns where a value draws: the value, or the bound that it passes. */
export function withinBounds(
	value: number,
	bounds: ValueBounds | null,
): number {
	if (bounds === null) return value;
	return Math.min(Math.max(value, bounds.low), bounds.high);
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

/** Where a drawn bar sits on the plot, in px. */
export interface BarBox {
	readonly left: number;
	readonly right: number;
	readonly top: number;
	readonly bottom: number;
}

/** The bar under the pointer: its period and its series, by place oldest first and in the legend. */
export interface PickedBar {
	readonly period: number;
	readonly series: number;
}

/** What {@link pickBar} reads to find the bar under the pointer. All lengths are in px. */
export interface PickInput {
	readonly x: number;
	readonly y: number;
	/** The left edge of the slot of the first period. */
	readonly firstSlot: number;
	/** The width of the slot of one period. */
	readonly slotWidth: number;
	readonly periodCount: number;
	readonly stacked: boolean;
	/** The center of the bar of each series, from the left edge of its slot. `null` when the series draws no bar. */
	readonly seriesCenters: readonly (number | null)[];
	/** The drawn bar of a period and a series, or `null` for a missing value. */
	readonly boxOf: (period: number, series: number) => BarBox | null;
}

/**
 * Finds the bar under the pointer, so the tooltip names one series. A bar
 * owns the column of the plot nearest its center, so a short bar is as easy
 * to hit as a tall one. The column of a missing value still picks its series,
 * so the tooltip reads "no value". In a stack every part shares one column,
 * so the pointer height picks the part, or the nearest part. A pointer
 * outside every slot picks nothing.
 */
export function pickBar(input: PickInput): PickedBar | null {
	const { x, y, firstSlot, slotWidth, periodCount, stacked } = input;
	if (slotWidth <= 0) return null;
	const period = Math.floor((x - firstSlot) / slotWidth);
	if (period < 0 || period >= periodCount) return null;
	const inSlot = x - firstSlot - period * slotWidth;
	const series = stacked
		? nearestPart(input, period, y)
		: nearestColumn(input.seriesCenters, inSlot);
	return series === null ? null : { period, series };
}

function nearestColumn(
	centers: readonly (number | null)[],
	inSlot: number,
): number | null {
	let best: number | null = null;
	let bestDistance = Number.POSITIVE_INFINITY;
	centers.forEach((center, series) => {
		if (center === null) return;
		const distance = Math.abs(inSlot - center);
		if (distance < bestDistance) {
			best = series;
			bestDistance = distance;
		}
	});
	return best;
}

function nearestPart(
	{ seriesCenters, boxOf }: PickInput,
	period: number,
	y: number,
): number | null {
	let best: number | null = null;
	let bestDistance = Number.POSITIVE_INFINITY;
	seriesCenters.forEach((_, series) => {
		const box = boxOf(period, series);
		if (box === null) return;
		const distance =
			y < box.top ? box.top - y : y > box.bottom ? y - box.bottom : 0;
		if (distance < bestDistance) {
			best = series;
			bestDistance = distance;
		}
	});
	return best;
}

/** Where one bar mark draws on the value axis, in px from the top of the plot. */
export interface MarkSpan {
	/** Sets which end takes the radius: the top of a positive mark, the bottom of a negative one. A zero takes none. */
	readonly kind: "positive" | "negative" | "zero";
	readonly top: number;
	readonly height: number;
}

/** What {@link markSpan} reads. All lengths are in px. */
export interface MarkInput {
	/** The `y` of the bar as Recharts gives it. */
	readonly y: number;
	/** The `height` of the bar as Recharts gives it. It is negative for some negative bars. */
	readonly height: number;
	readonly value: number;
	/** The room to leave at the base of the bar, such as the gap to the part below in a stack. */
	readonly gap: number;
	/** The height of the mark of a reported zero, and the least height of any mark. */
	readonly zeroMark: number;
	/** The width of the zero rule. */
	readonly zeroLine: number;
}

/**
 * Places one bar mark. A reported zero draws a mark of `zeroMark` px just
 * above its base, so it sits on the zero rule and not under it. Any other
 * value leaves `gap` px at its base, and is at least `zeroMark` px tall, so
 * a small part still shows. A mark never reaches past its data end: a part
 * smaller than its gap fills the gap from its data end inward.
 */
export function markSpan({
	y,
	height,
	value,
	gap,
	zeroMark,
	zeroLine,
}: MarkInput): MarkSpan {
	if (value === 0) {
		return { kind: "zero", top: y - zeroLine / 2 - zeroMark, height: zeroMark };
	}
	const top = Math.min(y, y + height);
	const bottom = Math.max(y, y + height);
	const size = Math.max(bottom - top - gap, zeroMark);
	return value > 0
		? {
				kind: "positive",
				top: Math.max(top, bottom - gap - size),
				height: size,
			}
		: {
				kind: "negative",
				top: Math.min(top + gap, bottom - size),
				height: size,
			};
}

/** A run of periods in a row that all hold a value: the first and the last index. */
export interface LineRun {
	readonly first: number;
	readonly last: number;
}

/**
 * Splits the points of a line into runs of values in a row. A missing value
 * ends a run, so the line breaks there and never joins its neighbors across
 * the gap (DESIGN.md §3 "Gaps in the data").
 */
export function lineRuns(points: readonly ChartPoint[]): LineRun[] {
	const runs: LineRun[] = [];
	points.forEach(({ value }, index) => {
		if (value === null) return;
		const previous = runs[runs.length - 1];
		if (previous?.last === index - 1) {
			runs[runs.length - 1] = { first: previous.first, last: index };
		} else {
			runs.push({ first: index, last: index });
		}
	});
	return runs;
}

/**
 * Returns the indexes of the points that keep a marker while no pointer is on
 * the chart, in order: the latest value, each derived value, and each value
 * with no value next to it. Such a value draws no segment, so the marker alone
 * shows it.
 */
export function restingMarkers(points: readonly ChartPoint[]): number[] {
	const runs = lineRuns(points);
	const latest = runs[runs.length - 1]?.last;
	return points.flatMap(({ value, derived }, index) =>
		value !== null &&
		(index === latest ||
			derived === true ||
			runs.some(({ first, last }) => first === index && last === index))
			? [index]
			: [],
	);
}

/** The most lines that carry a label at their end (DESIGN.md §3 "Legend and labels"). */
const MAX_END_LABELS = 5;

/**
 * Returns `true` when the lines can carry their name and latest value at
 * their end: at most five lines, the labels that draw lie at least
 * `labelHeight` px apart, and the labels take at most a third of the chart
 * width. `ends` holds the height of the value of each line in the latest
 * period, in px, or `null` for a line that draws no label.
 */
export function endLabelsFit({
	ends,
	labelHeight,
	labelWidth,
	chartWidth,
}: {
	readonly ends: readonly (number | null)[];
	readonly labelHeight: number;
	readonly labelWidth: number;
	readonly chartWidth: number;
}): boolean {
	if (ends.length > MAX_END_LABELS || labelWidth * 3 > chartWidth) {
		return false;
	}
	const places = ends.filter((end) => end !== null).sort((a, b) => a - b);
	return places.every(
		(place, index) => index === 0 || place - places[index - 1] >= labelHeight,
	);
}

/** What {@link nearestLine} reads. All lengths are in px on the plot. */
export interface NearestLineInput {
	readonly x: number;
	readonly y: number;
	/** The x of each period, oldest first. */
	readonly xs: readonly number[];
	/** For each series, the y of its value in each period, or `null` for a missing value. */
	readonly ys: readonly (readonly (number | null)[])[];
	/** The farthest a line can lie from the pointer and still count. */
	readonly within: number;
}

/**
 * Finds the line nearest the pointer, so a hover on a mark previews its
 * series (DESIGN.md §3 "Focus"). Each line counts at the height of its
 * segment under the pointer, and the nearest one within `within` px wins. A
 * line with a gap under the pointer draws no segment there and does not
 * count. A pointer left or right of every period finds no line.
 */
export function nearestLine({
	x,
	y,
	xs,
	ys,
	within,
}: NearestLineInput): number | null {
	const right = xs.findIndex((one) => one >= x);
	if (right === -1 || (right === 0 && xs[0] !== x)) return null;
	const left = xs[right] === x ? right : right - 1;
	const share = left === right ? 0 : (x - xs[left]) / (xs[right] - xs[left]);
	let best: number | null = null;
	let bestDistance = within;
	ys.forEach((line, series) => {
		const from = line[left];
		const to = line[right];
		if (from === null || to === null) return;
		const distance = Math.abs(from + share * (to - from) - y);
		if (distance <= bestDistance) {
			best = series;
			bestDistance = distance;
		}
	});
	return best;
}
