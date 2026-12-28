import type { CompanyFile } from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";

/** The note of card 1.2 when the latest annual report has no operating income. */
export const NO_OPERATING_MARGIN_NOTE =
	"The latest annual report does not show an operating income, so it gives no operating margin.";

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
