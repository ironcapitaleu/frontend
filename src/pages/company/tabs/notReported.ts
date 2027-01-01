import type { CompanyFile } from "../../../lib/company/companyFile";
import type { StatementLayout } from "../../../lib/company/statementLayouts";
import type { Nullable } from "../../../lib/company/types";
import { hasOperatingIncome } from "./statementLink";
import type { StatementKey } from "../../../lib/company/types";

/** The note of card 1.2 when the latest annual report has no operating income. */
export const NO_OPERATING_MARGIN_NOTE =
	"The latest annual report shows no operating income, so the year of that report has no operating margin.";

/**
 * Returns the accession number of the annual report that proves that the
 * company does not report `concept`, or `null` when the file holds no proof.
 */
export function notReportedIn(
	{ notReported }: CompanyFile,
	concept: string,
): Nullable<string> {
	return (
		notReported.find((entry) => entry.concept === concept)?.accessionNumber ??
		null
	);
}

/**
 * Returns the annual report that card 2.1 links as the proof, or `null` when
 * the card shows no line. Only an income statement with a row of the operating
 * income gets the line.
 */
export function operatingIncomeProof(
	file: CompanyFile,
	layout: StatementLayout,
	statement: StatementKey,
): Nullable<string> {
	return statement === "income" && hasOperatingIncome(layout)
		? notReportedIn(file, "OperatingIncome")
		: null;
}
