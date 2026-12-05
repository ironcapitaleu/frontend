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
 * `fiscalYearEndMonth`, such as `Q1 FY2027` for Apple's quarter that ends on
 * 2026-12-26. DESIGN.md §8 "Rules for the Company Page" holds the rule.
 */
export function fiscalQuarterLabel(
	endsOn: IsoDate,
	fiscalYearEndMonth: number,
): string {
	const date = shiftedDate(endsOn);
	const month = date.getUTCMonth() + 1;
	const fiscalYear =
		month <= fiscalYearEndMonth
			? date.getUTCFullYear()
			: date.getUTCFullYear() + 1;
	const monthOfFiscalYear = ((month - fiscalYearEndMonth + 11) % 12) + 1;
	return `Q${Math.ceil(monthOfFiscalYear / 3)} FY${fiscalYear}`;
}

function shiftedDate(endsOn: IsoDate): Date {
	return new Date(Date.parse(`${endsOn}T00:00:00Z`) - SHIFT_DAYS * DAY_MS);
}
