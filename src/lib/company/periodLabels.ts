import type { IsoDate } from "./types";

/**
 * The days that a period end moves back before the page dates it. A 52/53-week
 * year that ends a few days into the next month keeps its month.
 */
const SHIFT_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Labels the fiscal year that ends on `endsOn`, such as `FY2026` for Apple's
 * year that ends on 2026-09-26. DESIGN.md §8 "Rules for the Company Page"
 * holds the rule.
 */
export function fiscalYearLabel(endsOn: IsoDate): string {
	return `FY${shiftedDate(endsOn).getUTCFullYear()}`;
}

/**
 * Labels the quarter that ends on `endsOn` for a fiscal year that ends in
 * `yearEndMonth`, such as `Q1 FY2027` for Apple's quarter that ends on
 * 2026-12-26. {@link fiscalYearEndMonth} gives the month. DESIGN.md §8
 * "Rules for the Company Page" holds the rule.
 */
export function fiscalQuarterLabel(
	endsOn: IsoDate,
	yearEndMonth: number,
): string {
	const date = shiftedDate(endsOn);
	const month = date.getUTCMonth() + 1;
	const fiscalYear =
		month <= yearEndMonth ? date.getUTCFullYear() : date.getUTCFullYear() + 1;
	const monthOfFiscalYear = ((month - yearEndMonth + 11) % 12) + 1;
	return `Q${Math.ceil(monthOfFiscalYear / 3)} FY${fiscalYear}`;
}

/**
 * Returns the month in which the fiscal year that ends on `endsOn` ends, after
 * the shift of the labels, such as `12` for a year that ends on 2026-01-03.
 * The quarter labels use it, so a quarter and a year that end on the same day
 * name the same fiscal year.
 */
export function fiscalYearEndMonth(endsOn: IsoDate): number {
	return shiftedDate(endsOn).getUTCMonth() + 1;
}

function shiftedDate(endsOn: IsoDate): Date {
	return new Date(Date.parse(`${endsOn}T00:00:00Z`) - SHIFT_DAYS * DAY_MS);
}
