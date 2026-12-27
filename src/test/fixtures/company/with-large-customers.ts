import type { CompanyFile } from "@/lib/company/companyFile";
import { parseCompanyFile } from "@/lib/company/parseCompanyFile";
import type { CompanyListSource } from "@/lib/company/source";
import { goldCompanyFiles } from "./gold-company-files";
import { minimalCompanyFile } from "./minimal-company-file";

/** One made-up customer of a company file: the end of its fiscal year, its name, its share, its CIK, and whether it is a group. */
type MadeUpCustomer = readonly [
	endsOn: string,
	name: string,
	share: number,
	cik?: string | null,
	isGroup?: boolean,
];

/** A listed customer, a customer without a name, and an older fiscal year. The names and shares are made up. */
const NAMED_AND_UNNAMED: readonly MadeUpCustomer[] = [
	["2025-01-26", "Customer A", 0.12],
	["2026-01-25", "Example Stores Inc.", 0.29, "0000000002"],
	["2026-01-25", "Customer A", 0.104],
];

/** A list of companies that holds one customer and one supplier of these files, with made-up tickers. */
export const customerListSource: CompanyListSource = {
	list: async () => [
		{
			cik: "0000000002",
			name: "Example Stores Inc.",
			filedName: "Example Stores Inc.",
			tickers: ["EXST"],
		},
		{
			cik: "0000000003",
			name: "Example Supplier Corp",
			filedName: "Example Supplier Corp",
			tickers: ["EXSU"],
		},
	],
};

/** The section `large_customers` of a company file with `customers`. */
export function largeCustomers(
	customers: readonly MadeUpCustomer[] = NAMED_AND_UNNAMED,
) {
	return customers.map(([endsOn, name, share, cik = null, isGroup]) => ({
		fiscal_year: Number(endsOn.slice(0, 4)),
		fiscal_year_end: endsOn,
		member: name.replaceAll(/[^A-Za-z0-9]/g, ""),
		name,
		share,
		customer_cik: cik,
		is_group: isGroup,
		accession_number: `0000000001-${endsOn.slice(2, 4)}-000001`,
	}));
}

/** Two made-up companies that name the company of the file as a customer. */
const TWO_SUPPLIERS: readonly MadeUpCustomer[] = [
	["2025-12-31", "Example Supplier Corp", 0.41, "0000000003"],
	["2026-01-31", "Example Foods Inc.", 0.17, "0000000004"],
];

/** The section `dependent_companies` of a company file with `suppliers`, of `count` in total. */
export function dependentCompanies(
	suppliers: readonly MadeUpCustomer[] = TWO_SUPPLIERS,
	count = suppliers.length,
) {
	return {
		count,
		companies: suppliers.map(([endsOn, name, share, cik]) => ({
			cik,
			name,
			fiscal_year: Number(endsOn.slice(0, 4)),
			fiscal_year_end: endsOn,
			share,
			accession_number: `${cik}-26-000001`,
		})),
	};
}

/** The minimal company file with one segment, and two companies that name it as a customer. */
export function withDependentCompanies(): CompanyFile {
	return parseCompanyFile({
		...minimalCompanyFile(),
		dependent_companies: dependentCompanies(),
	});
}

/** The minimal company file with two companies that name it as a customer, and no segment. */
export function onlyDependentCompanies(): CompanyFile {
	return parseCompanyFile({
		...minimalCompanyFile(),
		segments: { fiscal_year_ends: [], segments: [] },
		dependent_companies: dependentCompanies(),
	});
}

/** The minimal company file with the 10 largest of 21 made-up companies that name it, one with a long name. */
export function manyDependentCompanies(): CompanyFile {
	return parseCompanyFile({
		...minimalCompanyFile(),
		dependent_companies: dependentCompanies(
			[
				[
					"2025-12-31",
					"Example Pharmaceutical Distribution Holdings, Inc.",
					0.41,
					"0000000003",
				],
				...Array.from(
					"BCDEFGHIJ",
					(letter, index): MadeUpCustomer => [
						"2025-12-31",
						`Example Supplier ${letter} Inc.`,
						0.4 - index / 50,
						String(index + 11).padStart(10, "0"),
					],
				),
			],
			21,
		),
	});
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
