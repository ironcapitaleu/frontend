import { formatPercent } from "../../../components/screener/format";
import type { CompanyFile } from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";
import { edgarFilingIndexUrl } from "./filingsTable";
import type { CustomerShareRow } from "./largeCustomers";

/** What card 3.7 shows. */
export interface DependentCompaniesCardData {
	/** Such as `Share of their total revenue · the 10 largest of 21 shares`. */
	readonly caption: string;
	/** The companies, the largest share first. The link to the report names its fiscal year. */
	readonly rows: readonly CustomerShareRow[];
}

/**
 * Builds card 3.7: the companies that name this company as a large customer in their latest annual
 * report. The company file holds only the largest shares, so the caption gives the count of all
 * companies when it is higher than the number of rows.
 *
 * @returns the card, or `null` when no company names this one.
 */
export function dependentCompaniesCard({
	dependentCompanies: { count, companies },
}: CompanyFile): Nullable<DependentCompaniesCardData> {
	if (companies.length === 0) return null;
	const part =
		count > companies.length
			? ` · the ${companies.length} largest of ${count} shares`
			: "";
	return {
		caption: `Share of their total revenue${part}`,
		rows: companies.map(
			({ cik, name, fiscalYear, share, accessionNumber }) => ({
				key: cik,
				name,
				cik,
				share: formatPercent(share * 100),
				report: fiscalYear.label,
				accessionNumber,
				edgarUrl: edgarFilingIndexUrl(cik, accessionNumber),
			}),
		),
	};
}
