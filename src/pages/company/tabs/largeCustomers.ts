import { formatPercent } from "../../../components/screener/format";
import type {
	CompanyFile,
	FiscalPeriod,
} from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";
import { edgarFilingIndexUrl } from "./filingsTable";

/** One row of card 3.6 or 3.7: a company and a share of revenue, as the table prints them. */
export interface CustomerShareRow {
	/** No other row of the table holds it. */
	readonly key: string;
	readonly name: string;
	/** The CIK behind the name, or `null` when the name stands for no known listed company. */
	readonly cik: Nullable<string>;
	/** The share of the total revenue, such as `29.0%`. */
	readonly share: string;
	/** The text of the link to the report, such as `Report`. */
	readonly report: string;
	readonly accessionNumber: string;
	/** The annual report on SEC EDGAR, or `null` when its number is malformed. */
	readonly edgarUrl: Nullable<string>;
}

/** What card 3.6 shows for one fiscal year. */
export interface LargeCustomersCardData {
	/** The fiscal years with a large customer, newest first. */
	readonly years: readonly FiscalPeriod[];
	readonly year: FiscalPeriod;
	/** The single customers of `year`, the largest share first. */
	readonly rows: readonly CustomerShareRow[];
	/** The groups of customers of `year`, such as `Ten Largest Customers`, the largest share first. */
	readonly groups: readonly CustomerShareRow[];
	/** Says that the file holds no customer after `year`, or `null` when `year` is not the newest of `years` or is the last fiscal year. */
	readonly ended: Nullable<string>;
}

/**
 * Builds card 3.6 for the fiscal year that ends on `endsOn`. The newest year stands in when `endsOn`
 * is `null` or names a year without a large customer.
 *
 * @returns the card, or `null` when the company file holds no large customer.
 */
export function largeCustomersCard(
	{ company, financials, largeCustomers }: CompanyFile,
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
	const lastYear = financials.annual.periods.at(-1);
	// The two sections can give one fiscal year end dates that differ by a few days, so the label must differ too.
	const isOld =
		lastYear !== undefined &&
		lastYear.endsOn > years[0].endsOn &&
		lastYear.label !== years[0].label;
	const rowsOf = (group: boolean): readonly CustomerShareRow[] =>
		largeCustomers
			.filter(
				({ fiscalYear, isGroup }) =>
					fiscalYear.endsOn === year.endsOn && isGroup === group,
			)
			.sort((first, second) => second.share - first.share)
			.map(({ member, name, share, customerCik, accessionNumber }) => ({
				key: member,
				name,
				cik: customerCik,
				share: formatPercent(share * 100),
				report: "Report",
				accessionNumber,
				edgarUrl: edgarFilingIndexUrl(company.cik, accessionNumber),
			}));
	return {
		years,
		year,
		ended:
			isOld && year === years[0]
				? `none in our data after ${year.label}`
				: null,
		rows: rowsOf(false),
		groups: rowsOf(true),
	};
}
