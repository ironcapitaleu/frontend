import type { ShareCount } from "../../../lib/company/companyFile";

/** The most days between two balance sheet dates that count as one quarter apart (DESIGN.md §8 "Shareholder Returns"). */
export const QUARTER_GAP_DAYS = 120;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The change in shares outstanding from one balance sheet date to the next. */
export interface ShareChange {
	/** The change as a fraction of the count before, so `-0.03` is a fall of 3%. */
	readonly ratio: number;
	/** The change in shares, such as `-553000000`. */
	readonly shares: number;
}

/**
 * Returns the change in shares outstanding at each date of `counts` against
 * the date before it, in the same order. The first date gets `null`. So does
 * a date more than {@link QUARTER_GAP_DAYS} days after the date before it,
 * since a gap in the file is no quarter, and a date whose count before is not
 * above zero.
 */
export function quarterChanges(
	counts: readonly ShareCount[],
): (ShareChange | null)[] {
	return counts.map((count, index) => {
		const before = counts[index - 1];
		if (
			before === undefined ||
			before.sharesOutstanding <= 0 ||
			daysBetween(before.period.endsOn, count.period.endsOn) > QUARTER_GAP_DAYS
		) {
			return null;
		}
		const shares = count.sharesOutstanding - before.sharesOutstanding;
		return { ratio: shares / before.sharesOutstanding, shares };
	});
}

/** Returns the whole days between two ISO dates, in either order. */
export function daysBetween(first: string, second: string): number {
	return Math.round(Math.abs(Date.parse(second) - Date.parse(first)) / DAY_MS);
}
