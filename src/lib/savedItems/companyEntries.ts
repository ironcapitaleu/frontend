import type { ScreenerRow } from "../screener/source";
import type { SavedCompany } from "./gateway";

/** A saved company with its figures. */
export interface SavedCompanyEntry {
	readonly company: SavedCompany;
	/** The row of the screener file, or `null` if the file does not hold the company. */
	readonly row: ScreenerRow | null;
}

/**
 * Finds the figures of each saved company in `rows`, and puts the newest filing
 * first. Companies with the same filing date, or without one, stand by the date
 * of the save, the newest first.
 */
export function savedCompanyEntries(
	companies: readonly SavedCompany[],
	rows: readonly ScreenerRow[],
): SavedCompanyEntry[] {
	const rowOf = new Map(rows.map((row) => [row.cik, row]));
	return companies
		.map((company) => ({ company, row: rowOf.get(company.cik) ?? null }))
		.sort(
			(a, b) =>
				filedOf(b).localeCompare(filedOf(a)) ||
				b.company.savedAt.getTime() - a.company.savedAt.getTime(),
		);
}

/** The date of the latest filing. An empty text sorts after every date. */
const filedOf = ({ row }: SavedCompanyEntry) => row?.latestFiled ?? "";

/** The name of the company, or its CIK, such as `CIK 0000320193`, without a row. */
export const entryName = ({ company, row }: SavedCompanyEntry) =>
	row?.name ?? `CIK ${company.cik}`;
