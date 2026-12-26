import { formatPercent } from "../../../components/screener/format";
import type {
	CompanyFile,
	FiscalPeriod,
} from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";
import { edgarFilingIndexUrl } from "./filingsTable";

/** One row of card 3.6: a customer as the table prints it. */
export interface LargeCustomerRow {
	/** The member as filed. No other row of the year holds it. */
	readonly key: string;
	readonly name: string;
	/** The page of the customer, or `null` when the name stands for no known listed company. */
	readonly path: Nullable<string>;
	/** The share of the total revenue, such as `29.0%`. */
	readonly share: string;
	readonly accessionNumber: string;
	/** The annual report on SEC EDGAR, or `null` when its number is malformed. */
	readonly edgarUrl: Nullable<string>;
}

/** What card 3.6 shows for one fiscal year. */
export interface LargeCustomersCardData {
	/** The fiscal years with a large customer, newest first. */
	readonly years: readonly FiscalPeriod[];
	readonly year: FiscalPeriod;
	/** The customers of `year`, the largest share first. */
	readonly rows: readonly LargeCustomerRow[];
}

/**
 * Builds card 3.6 for the fiscal year that ends on `endsOn`. The newest year stands in when `endsOn`
 * is `null` or names a year without a large customer.
 *
 * @returns the card, or `null` when the company file holds no large customer.
 */
export function largeCustomersCard(
	{ company, largeCustomers }: CompanyFile,
	endsOn: Nullable<string>,
): Nullable<LargeCustomersCardData> {
	const byEnd = new Map(
		largeCustomers.map(({ fiscalYear }) => [fiscalYear.endsOn, fiscalYear]),
	);
	const years = [...byEnd.values()].sort((first, second) =>
		second.endsOn.localeCompare(first.endsOn),
	);
	const year = years.find((one) => one.endsOn === endsOn) ?? years[0];
	if (year === undefined) return null;
	return {
		years,
		year,
		rows: largeCustomers
			.filter(({ fiscalYear }) => fiscalYear.endsOn === year.endsOn)
			.sort((first, second) => second.share - first.share)
			.map(({ member, name, share, customerCik, accessionNumber }) => ({
				key: member,
				name,
				path: customerCik === null ? null : `/companies/${customerCik}`,
				share: formatPercent(share * 100),
				accessionNumber,
				edgarUrl: edgarFilingIndexUrl(company.cik, accessionNumber),
			})),
	};
}
