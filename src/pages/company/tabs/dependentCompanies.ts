import { formatPercent } from "../../../components/screener/format";
import type { CompanyFile } from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";
import { edgarFilingIndexUrl } from "./filingsTable";
import type { CustomerShareRow } from "./largeCustomers";

/** One row of card 3.7. */
export interface DependentCompanyRow extends CustomerShareRow {
	/** The name in the form of `untaggedName`, for the HTML without JavaScript. */
	readonly filedName: string;
}

/** What card 3.7 shows. */
export interface DependentCompaniesCardData {
	/** Such as `Share of their total revenue · the 10 largest of 21 shares`. */
	readonly caption: string;
	/** The companies, the largest share first. The link to the report names its fiscal year. */
	readonly rows: readonly DependentCompanyRow[];
}

/**
 * Builds card 3.7: the companies that name this company as a large customer in their latest annual
 * report, `limit` at most. The company file holds only the largest shares, so the caption gives the
 * count of all companies when it is higher than the number of rows.
 *
 * @returns the card, or `null` when no company names this one.
 */
export function dependentCompaniesCard(
	{ dependentCompanies: { count, companies } }: CompanyFile,
	limit = companies.length,
): Nullable<DependentCompaniesCardData> {
	if (companies.length === 0) return null;
	const largest = [...companies]
		.sort((first, second) => second.share - first.share)
		.slice(0, limit);
	const part =
		count > largest.length
			? ` · the ${largest.length} largest of ${count} shares`
			: "";
	return {
		caption: `Share of their total revenue${part}`,
		rows: largest.map(
			({ cik, name, filedName, fiscalYear, share, accessionNumber }) => ({
				key: cik,
				name,
				filedName,
				cik,
				share: formatPercent(share * 100),
				report: fiscalYear.label,
				accessionNumber,
				edgarUrl: edgarFilingIndexUrl(cik, accessionNumber),
			}),
		),
	};
}
