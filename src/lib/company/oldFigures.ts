import type { CompanyFile } from "./companyFile";
import type { PeriodView } from "./tabs";
import type { IsoDate, Nullable } from "./types";

/**
 * The age in months above which the latest period of a company is old. A company
 * that files on time and keeps its year end has a year of at most about 16 months,
 * and a quarter of at most about 7 months. A company that moves its year end can
 * pass the limit for a year before its next annual report. The MCP server uses the
 * same limits.
 */
const OLD_AFTER_MONTHS: Readonly<Record<PeriodView, number>> = {
	annual: 18,
	quarterly: 9,
};

const PERIOD_NAMES: Readonly<Record<PeriodView, string>> = {
	annual: "fiscal year",
	quarterly: "quarter",
};

/**
 * Says that the figures of a view are old, or returns `null` when they are not.
 * The age counts from the date of the data. The file does not say why newer
 * figures are missing, so the text gives no reason.
 */
export function oldFiguresNote(
	{ company, financials }: Pick<CompanyFile, "company" | "financials">,
	view: PeriodView,
): Nullable<string> {
	const latest = financials[view].periods.at(-1);
	if (latest === undefined) return null;
	if (monthsAfter(latest.endsOn, OLD_AFTER_MONTHS[view]) >= company.asOf)
		return null;
	return `Old figures. The latest ${PERIOD_NAMES[view]} that we have is ${latest.label}, which ended on ${latest.endsOn}.`;
}

/** The date `months` after `date`. If the month is too short for the day, its last day counts. */
function monthsAfter(date: IsoDate, months: number): string {
	const [year, month, day] = date.split("-").map(Number);
	const end = new Date(Date.UTC(year, month + months, 0));
	end.setUTCDate(Math.min(day, end.getUTCDate()));
	return end.toISOString().slice(0, 10);
}
