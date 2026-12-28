import { isAnnualOnly } from "../../../lib/company/annualOnly";
import type { CompanyFile, ShareCount } from "../../../lib/company/companyFile";
import { YEAR_DAYS } from "./chartSeries";

/** How far apart the share counts of a company lie (DESIGN.md §8 "Shareholder Returns"). */
export interface CountSpacing {
	/** The period between two counts, as the cards name it. */
	readonly period: "quarter" | "year";
	/** The quarters of one step between two counts. */
	readonly quarters: number;
	/** The fewest days between two balance sheet dates that count as one period apart. */
	readonly leastDays: number;
	/** The most days between two balance sheet dates that count as one period apart. */
	readonly mostDays: number;
}

/** The spacing of a company that reports each quarter. */
export const QUARTERLY_COUNTS: CountSpacing = {
	period: "quarter",
	quarters: 1,
	leastDays: 0,
	mostDays: 120,
};

/** The spacing of a company without quarters. */
export const YEARLY_COUNTS: CountSpacing = {
	period: "year",
	quarters: 4,
	leastDays: YEAR_DAYS.least,
	mostDays: YEAR_DAYS.most,
};

/** Returns the spacing of the share counts of `file`. */
export function countSpacing(
	file: Pick<CompanyFile, "financials">,
): CountSpacing {
	return isAnnualOnly(file.financials) ? YEARLY_COUNTS : QUARTERLY_COUNTS;
}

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
 * a date that lies closer to the date before it, or further from it, than `spacing`
 * allows, since that distance is no period, and a date whose count before is not above zero.
 */
export function countChanges(
	counts: readonly ShareCount[],
	spacing: CountSpacing,
): (ShareChange | null)[] {
	return counts.map((count, index) => {
		const before = counts[index - 1];
		if (before === undefined || before.sharesOutstanding <= 0) return null;
		const days = daysBetween(before.period.endsOn, count.period.endsOn);
		if (days < spacing.leastDays || days > spacing.mostDays) return null;
		const shares = count.sharesOutstanding - before.sharesOutstanding;
		return { ratio: shares / before.sharesOutstanding, shares };
	});
}

/** Returns the whole days between two ISO dates, in either order. */
export function daysBetween(first: string, second: string): number {
	return Math.round(Math.abs(Date.parse(second) - Date.parse(first)) / DAY_MS);
}
