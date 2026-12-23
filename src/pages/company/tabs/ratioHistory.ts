/**
 * The least height of a bar as a share of the plot: about 2 px of the 32 px
 * plot of the strip. A value other than zero never draws lower.
 */
export const MIN_BAR = 0.08;

/** One bar of a ratio history. */
export interface HistoryBar {
	/** The side of the zero line on which the bar draws. A zero counts as above. */
	readonly side: "above" | "below";
	/** The height as a share of the plot, or `0` for a value of zero. */
	readonly height: number;
}

/** The bars of a ratio over the fiscal years, and the place of their zero line. */
export interface RatioHistory {
	/** The room above the zero line, as a share of the plot. It is `1` when no value is below zero. */
	readonly above: number;
	/** One bar per value, in the order of the values. `null` for a missing value. */
	readonly bars: readonly (HistoryBar | null)[];
}

/**
 * Places the bars of a ratio around a zero line. Both sides share one scale,
 * set by the largest value above zero and the lowest one below it. A side
 * with a value keeps room for a bar of {@link MIN_BAR}, so a small value next
 * to a large one of the other sign still draws. `barBoxes` caps its floor at
 * the room on one side of the zero line. This function reserves that room,
 * because the floor of `barBoxes` is under 1 px on this short plot.
 */
export function ratioHistory(values: readonly (number | null)[]): RatioHistory {
	const present = values.filter((value) => value !== null);
	const highest = Math.max(0, ...present);
	const depth = -Math.min(0, ...present);
	const above = roomAbove(highest, depth);
	const scale = Math.min(
		highest > 0 ? above / highest : Number.POSITIVE_INFINITY,
		depth > 0 ? (1 - above) / depth : Number.POSITIVE_INFINITY,
	);
	return {
		above,
		bars: values.map((value) => (value === null ? null : toBar(value, scale))),
	};
}

/** Returns the share of the plot above the zero line, with room for {@link MIN_BAR} on each side that holds a value. */
function roomAbove(highest: number, depth: number): number {
	if (depth === 0) return 1;
	if (highest === 0) return 0;
	return Math.min(1 - MIN_BAR, Math.max(MIN_BAR, highest / (highest + depth)));
}

function toBar(value: number, scale: number): HistoryBar {
	return {
		side: value < 0 ? "below" : "above",
		height: value === 0 ? 0 : Math.max(MIN_BAR, Math.abs(value) * scale),
	};
}
