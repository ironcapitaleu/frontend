// The scales, the counts, and the drag of a distribution. DESIGN.md §7, "Columns"
// and "Filters", holds the rules.

import type { ScreenerRow } from "@/lib/screener/source";

import type { NumericRowField, Range } from "./screener.logic";

/** The two ends of a {@link Range}. */
export type RangeEnd = keyof Range;

/** Powers of ten from 1M to 100B, with the steps 2 and 5 between them. */
const LOG_EDGES: readonly number[] = [
	...[1e6, 1e7, 1e8, 1e9, 1e10].flatMap((power) => [
		power,
		2 * power,
		5 * power,
	]),
	1e11,
];

/** The size of an amount on each side of zero, from 10M to 10B. */
const SIGNED_SIZES: readonly number[] = [1e7, 3e7, 1e8, 3e8, 1e9, 3e9, 1e10];

/** A log scale on both sides of zero, with one linear step from zero to 10M on each side. */
const SIGNED_LOG_EDGES: readonly number[] = [
	...SIGNED_SIZES.map((size) => -size).reverse(),
	0,
	...SIGNED_SIZES,
	3e10,
];

const SHARE_EDGES = percentEdges(0, 100, 5);
const MARGIN_EDGES = percentEdges(-50, 50, 5);

/** The bounds between the bars of each field, in the unit of the field, from low to high. */
const EDGES: Readonly<Record<NumericRowField, readonly number[]>> = {
	revenueTtm: LOG_EDGES,
	revenueGrowthTtm: percentEdges(-50, 100, 10),
	grossMarginTtm: SHARE_EDGES,
	operatingMarginTtm: MARGIN_EDGES,
	netMarginTtm: MARGIN_EDGES,
	freeCashFlowTtm: SIGNED_LOG_EDGES,
	freeCashFlowMarginTtm: MARGIN_EDGES,
	netDebt: SIGNED_LOG_EDGES,
	sharesChange1y: percentEdges(-10, 20, 2),
	netIncomeTtm: SIGNED_LOG_EDGES,
	researchDevelopmentShareTtm: SHARE_EDGES,
	cashAndInvestments: LOG_EDGES,
	longTermDebt: LOG_EDGES,
	equity: SIGNED_LOG_EDGES,
	sharesOutstanding: LOG_EDGES,
};

/** The values that the larger distribution names under its bars, by scale. */
const TICKS = new Map<readonly number[], readonly number[]>([
	[LOG_EDGES, [1e6, 1e8, 1e10]],
	[SIGNED_LOG_EDGES, [-1e10, -1e8, 0, 1e8, 1e10]],
	[SHARE_EDGES, [0.25, 0.5, 0.75]],
	[MARGIN_EDGES, [-0.5, -0.25, 0, 0.25, 0.5]],
	[EDGES.revenueGrowthTtm, [-0.5, 0, 0.5, 1]],
	[EDGES.sharesChange1y, [-0.1, 0, 0.1, 0.2]],
]);

/** The fields whose first drag sets "at most", as their ready-made ranges do. */
const MAX_FIRST: ReadonlySet<NumericRowField> = new Set<NumericRowField>([
	"netDebt",
	"sharesChange1y",
]);

/** How many bars the distribution of `field` has: one between two edges, and one beyond each end. */
export function barCount(field: NumericRowField): number {
	return EDGES[field].length + 1;
}

/** The values to name under the bars of `field`, from low to high. */
export function ticksOf(field: NumericRowField): readonly number[] {
	return TICKS.get(EDGES[field]) ?? [];
}

/**
 * Counts the rows in each bar of `field`. A value on an edge counts in the bar
 * above it. The first and the last bar hold every value beyond the scale. A
 * row without a value counts in no bar.
 */
export function countBars(
	rows: readonly ScreenerRow[],
	field: NumericRowField,
): number[] {
	const counts = new Array<number>(barCount(field)).fill(0);
	for (const row of rows) {
		const value = row[field];
		if (value !== null) counts[edgesUpTo(EDGES[field], value)] += 1;
	}
	return counts;
}

/**
 * Where `value` sits on the distribution of `field`, from 0 at the left end to
 * 1 at the right end. A value beyond the scale sits in the middle of the first
 * or the last bar.
 */
export function positionOf(field: NumericRowField, value: number): number {
	const edges = EDGES[field];
	const bars = barCount(field);
	const above = edgesUpTo(edges, value);
	if (above === 0) return 0.5 / bars;
	const lower = edges[above - 1];
	if (above === edges.length)
		return (above + (value === lower ? 0 : 0.5)) / bars;
	return (above + (value - lower) / (edges[above] - lower)) / bars;
}

/**
 * The end of `range` that a press at `position` moves: the nearer one. Without
 * a range, it is the end that the ready-made ranges of `field` set first. If
 * both ends sit at one place, it is the end on the side of the press.
 */
export function endToDrag(
	field: NumericRowField,
	range: Range,
	position: number,
): RangeEnd {
	if (range.min === null && range.max === null)
		return MAX_FIRST.has(field) ? "max" : "min";
	const min = range.min === null ? 0 : positionOf(field, range.min);
	const max = range.max === null ? 1 : positionOf(field, range.max);
	const toMin = Math.abs(position - min);
	const toMax = Math.abs(position - max);
	if (toMin === toMax) return position < min ? "min" : "max";
	return toMin < toMax ? "min" : "max";
}

/**
 * The range after the reader drags `end` to `position`. The end snaps to the
 * nearest edge between two bars. At its own side of the scale, it opens. It
 * stops one edge before the other end, so the two never cross. Anywhere
 * else, an end less than half a bar from `position` stays, so a press on a
 * typed bound such as 23% keeps it.
 */
export function dragTo(
	field: NumericRowField,
	range: Range,
	end: RangeEnd,
	position: number,
): Range {
	const edges = EDGES[field];
	const bars = barCount(field);
	const bound = range[end];
	const ownSide = end === "min" ? 0 : 1;
	if (
		bound !== null &&
		position !== ownSide &&
		Math.abs(position - positionOf(field, bound)) < 0.5 / bars
	)
		return range;
	const index = Math.round(position * bars) - 1;
	if (end === "min") {
		const { max } = range;
		const free = max === null ? edges : edges.filter((edge) => edge < max);
		return { ...range, min: free[Math.min(index, free.length - 1)] ?? null };
	}
	const { min } = range;
	const taken = min === null ? 0 : edges.filter((edge) => edge <= min).length;
	return { ...range, max: edges[Math.max(index, taken)] ?? null };
}

/** The bounds from `from` to `to` percent in equal steps, as fractions. */
function percentEdges(from: number, to: number, step: number): number[] {
	return Array.from(
		{ length: (to - from) / step + 1 },
		(_, index) => (from + index * step) / 100,
	);
}

/** How many of `edges` are at or below `value`, which is also the index of its bar. */
function edgesUpTo(edges: readonly number[], value: number): number {
	let bar = 0;
	while (bar < edges.length && edges[bar] <= value) bar += 1;
	return bar;
}
