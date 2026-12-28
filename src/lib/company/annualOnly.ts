import type { CompanyFile, FinancialsBlock, ReportForm } from "./companyFile";
import type { Nullable } from "./types";

/** The forms of a quarterly report. */
const QUARTERLY_FORMS: readonly ReportForm[] = [
	"10-Q",
	"10-QT",
	"10-Q/A",
	"10-QT/A",
];

/**
 * Whether a company has fiscal years but no quarters, such as a foreign company
 * that reports on form 20-F. Its page shows the annual view only. A company
 * with neither has no view to prefer, so the answer is `false`.
 */
export function isAnnualOnly({
	annual,
	quarterly,
}: {
	readonly annual: Pick<FinancialsBlock, "periods">;
	readonly quarterly: Pick<FinancialsBlock, "periods">;
}): boolean {
	return annual.periods.length > 0 && quarterly.periods.length === 0;
}

/**
 * Says why the page of a company has no quarterly view, or returns `null` when
 * it has one. A company that lists a 10-Q does file quarterly reports, so its
 * line does not say that it files none.
 */
export function annualOnlyNote(
	file: Pick<CompanyFile, "financials" | "filings">,
): Nullable<string> {
	if (!isAnnualOnly(file.financials)) return null;
	return file.filings.some(({ form }) => QUARTERLY_FORMS.includes(form))
		? "Annual figures only. We found no quarterly figures in the reports of this company."
		: "Annual figures only. This company files no quarterly reports in a form that we can read.";
}
