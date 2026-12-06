import type { ChartPeriod } from "./ChartCard";

/** A run of periods that the reader picks on a chart, by the end dates of its first and last period. */
export interface PeriodRange {
	/** The end date of the earlier period. */
	readonly from: string;
	/** The end date of the later period. */
	readonly to: string;
}

/** The places of the first and the last period of a range, oldest first. */
export interface RangeSlots {
	readonly first: number;
	readonly last: number;
}

/**
 * Returns the range from the period at `anchor` to the period at `reach`, in
 * either order, or `null` when both are the same period or either is past
 * the ends of `periods`. `periods` runs oldest first.
 */
export function rangeBetween(
	periods: readonly ChartPeriod[],
	anchor: number,
	reach: number,
): PeriodRange | null {
	const first = periods[Math.min(anchor, reach)];
	const last = periods[Math.max(anchor, reach)];
	if (first === undefined || last === undefined || first === last) return null;
	return { from: first.end, to: last.end };
}

/**
 * Returns the places of the ends of `range` in `periods`, oldest first, or
 * `null` when `range` is `null` or names a period that `periods` lacks.
 */
export function rangeSlots(
	periods: readonly ChartPeriod[],
	range: PeriodRange | null,
): RangeSlots | null {
	if (range === null) return null;
	const first = periods.findIndex(({ end }) => end === range.from);
	const last = periods.findIndex(({ end }) => end === range.to);
	if (first < 0 || last < 0 || first >= last) return null;
	return { first, last };
}

/**
 * Returns the place of the period whose slot holds `x`, in px from the left
 * of the plot. A point left of the first slot gives the first period, and a
 * point right of the last slot gives the last period.
 */
export function slotAt(
	x: number,
	firstSlot: number,
	slotWidth: number,
	count: number,
): number {
	const slot = Math.floor((x - firstSlot) / (slotWidth || 1));
	return Math.max(0, Math.min(count - 1, slot));
}
