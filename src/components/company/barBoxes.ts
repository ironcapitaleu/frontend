import { MIN_MARK_SHARE } from "./periodChart";

/**
 * The least height of a known non-zero bar, in percent of the plot. About
 * 1.3 px of the 64 px plot, so a small value never reads as a missing year.
 */
const MIN_HEIGHT = MIN_MARK_SHARE * 100;

/** Where one bar draws, in percent of the plot height. */
export interface BarBox {
	/** The top edge of the bar, from 0 to 100 percent of the plot height. */
	readonly top: number;
	/** The height of the bar, from 0 to 100 percent. `0` for a missing or zero value. */
	readonly height: number;
}

/**
 * Returns where each of `values` draws. One scale spans the lowest and the
 * highest value and always holds zero, so a negative value draws below the
 * zero line. A known non-zero value is at least {@link MIN_HEIGHT} tall, but
 * never taller than the room on its side of the zero line. So for the values
 * `[100, -10000]` the positive bar is under 2% tall. A `null` or zero value
 * gets a height of `0`, and `barStyle` draws a zero as a 2 px mark.
 */
export function barBoxes(values: readonly (number | null)[]): {
	boxes: BarBox[];
	zero: number;
} {
	const known = values.filter((value) => value !== null);
	const high = Math.max(0, ...known);
	const low = Math.min(0, ...known);
	const span = high - low;
	const zero = span === 0 ? 100 : (high / span) * 100;
	const boxes = values.map((value) => {
		const room = value !== null && value > 0 ? zero : 100 - zero;
		const height =
			value === null || value === 0 || span === 0
				? 0
				: Math.min(Math.max((Math.abs(value) / span) * 100, MIN_HEIGHT), room);
		return { top: value !== null && value > 0 ? zero - height : zero, height };
	});
	return { boxes, zero };
}
