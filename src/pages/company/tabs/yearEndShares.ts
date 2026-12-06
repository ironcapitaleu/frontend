import type { ShareCount } from "../../../lib/company/companyFile";
import type { IsoDate, Nullable } from "../../../lib/company/types";

/** The most days between a fiscal year end and the balance sheet date whose shares stand for it (DESIGN.md §8 "Shareholder Returns"). */
export const MATCH_WINDOW_DAYS = 45;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Returns the shares outstanding at each of `yearEnds`, in the same order. A
 * year end takes the shares of the balance sheet date nearest to it, if that
 * date lies within {@link MATCH_WINDOW_DAYS} days before or after. Of two
 * dates equally far from it, the one first in `shares` wins. A year end with
 * no such date gets `null`.
 */
export function sharesAtYearEnds(
	yearEnds: readonly IsoDate[],
	shares: readonly ShareCount[],
): Nullable<number>[] {
	return yearEnds.map((yearEnd) => {
		let nearest: ShareCount | null = null;
		let nearestDays = Number.POSITIVE_INFINITY;
		for (const count of shares) {
			const days = daysBetween(yearEnd, count.period.endsOn);
			if (days < nearestDays) {
				nearest = count;
				nearestDays = days;
			}
		}
		return nearest !== null && nearestDays <= MATCH_WINDOW_DAYS
			? nearest.sharesOutstanding
			: null;
	});
}

/**
 * Returns the change in shares outstanding at each of `yearEnds` against the
 * year end before it, as a fraction, so `-0.03` is a fall of 3%. The first
 * year end gets `null`. So does a year end when it or the year end before it
 * has no matched shares or a count of zero.
 */
export function shareChanges(
	yearEnds: readonly IsoDate[],
	shares: readonly ShareCount[],
): Nullable<number>[] {
	const atYearEnds = sharesAtYearEnds(yearEnds, shares);
	return atYearEnds.map((current, index) => {
		const before = index > 0 ? atYearEnds[index - 1] : null;
		return current === null || current <= 0 || before === null || before <= 0
			? null
			: current / before - 1;
	});
}

/** Returns the number of whole days between two ISO dates, in either order. */
function daysBetween(first: IsoDate, second: IsoDate): number {
	return Math.round(Math.abs(Date.parse(first) - Date.parse(second)) / DAY_MS);
}
