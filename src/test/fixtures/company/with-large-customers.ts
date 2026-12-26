import type { CompanyFile } from "@/lib/company/companyFile";
import { parseCompanyFile } from "@/lib/company/parseCompanyFile";
import type { CompanyListSource } from "@/lib/company/source";
import { goldCompanyFiles } from "./gold-company-files";
import { minimalCompanyFile } from "./minimal-company-file";

/** One made-up customer of a company file: the end of its fiscal year, its name, its share, and its CIK. */
type MadeUpCustomer = readonly [
	endsOn: string,
	name: string,
	share: number,
	cik?: string,
];

/** A listed customer, a customer without a name, and an older fiscal year. The names and shares are made up. */
const NAMED_AND_UNNAMED: readonly MadeUpCustomer[] = [
	["2025-01-26", "Customer A", 0.12],
	["2026-01-25", "Example Stores Inc.", 0.29, "0000000002"],
	["2026-01-25", "Customer A", 0.104],
];

/** A list of companies that holds the one listed customer of these files, with a made-up ticker. */
export const customerListSource: CompanyListSource = {
	list: async () => [
		{
			cik: "0000000002",
			name: "Example Stores Inc.",
			filedName: "Example Stores Inc.",
			tickers: ["EXST"],
		},
	],
};

/** The section `large_customers` of a company file with `customers`. */
export function largeCustomers(
	customers: readonly MadeUpCustomer[] = NAMED_AND_UNNAMED,
) {
	return customers.map(([endsOn, name, share, cik = null]) => ({
		fiscal_year: Number(endsOn.slice(0, 4)),
		fiscal_year_end: endsOn,
		member: name.replaceAll(/[^A-Za-z0-9]/g, ""),
		name,
		share,
		customer_cik: cik,
		accession_number: `0000000001-${endsOn.slice(2, 4)}-000001`,
	}));
}

/** The minimal company file with one segment and `customers`. */
export function withLargeCustomers(
	customers?: readonly MadeUpCustomer[],
): CompanyFile {
	return parseCompanyFile({
		...minimalCompanyFile(),
		large_customers: largeCustomers(customers),
	});
}

/** The minimal company file with `customers` and no segment. */
export function onlyLargeCustomers(
	customers?: readonly MadeUpCustomer[],
): CompanyFile {
	return parseCompanyFile({
		...minimalCompanyFile(),
		segments: { fiscal_year_ends: [], segments: [] },
		large_customers: largeCustomers(customers),
	});
}

/** Meta with nine made-up customers in one fiscal year, one of them with a long name. */
export function manyLargeCustomers(): CompanyFile {
	return parseCompanyFile({
		...(goldCompanyFiles.META as object),
		large_customers: largeCustomers([
			["2025-12-31", "Example Pharmaceutical Distribution Holdings, Inc.", 0.1],
			...Array.from(
				"ABCDEFGH",
				(letter, index): MadeUpCustomer => [
					"2025-12-31",
					`Customer ${letter}`,
					0.11 - index / 1000,
				],
			),
		]),
	});
}
