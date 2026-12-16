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
 * 2026-12-26. {@link labelYearEndMonth} gives the month. DESIGN.md §8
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
 * Returns the month that the period labels treat as the end of the fiscal
 * year that ends on `endsOn`, such as `12` for a year that ends on 2026-01-03.
 * The quarter labels use it, so a quarter and a year that end on the same day
 * name the same fiscal year.
 */
export function labelYearEndMonth(endsOn: IsoDate): number {
	return shiftedDate(endsOn).getUTCMonth() + 1;
}

const MONTH = new Intl.DateTimeFormat("en-US", {
	month: "short",
	timeZone: "UTC",
});

/**
 * Names the months of a period of `months` months that ends on `endsOn`,
 * such as `Oct 2024 – Sep 2025` for Apple's fiscal year 2025 or
 * `Oct – Dec 2024` for its first quarter. The last month follows the dating
 * rule of the labels, so a year that ends on 2025-10-01 ends in September.
 */
export function monthSpan(endsOn: IsoDate, months: number): string {
	const last = shiftedDate(endsOn);
	const first = new Date(
		Date.UTC(last.getUTCFullYear(), last.getUTCMonth() - months + 1, 1),
	);
	const lastText = lastMonth(endsOn);
	const firstText =
		first.getUTCFullYear() === last.getUTCFullYear()
			? MONTH.format(first)
			: `${MONTH.format(first)} ${first.getUTCFullYear()}`;
	return `${firstText} – ${lastText}`;
}

/**
 * Names the last month of a period that ends on `endsOn`, such as `Sep 2025`
 * for Apple's fiscal year 2025. It follows the dating rule of
 * {@link monthSpan}.
 */
export function lastMonth(endsOn: IsoDate): string {
	const last = shiftedDate(endsOn);
	return `${MONTH.format(last)} ${last.getUTCFullYear()}`;
}

/** Returns the days from `from` to `to`, negative if `to` is earlier. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
	return (
		(Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS
	);
}

function shiftedDate(endsOn: IsoDate): Date {
	return new Date(Date.parse(`${endsOn}T00:00:00Z`) - SHIFT_DAYS * DAY_MS);
}
