import { listedCompanies } from "./companySitemap.mjs";

/** The name of the file under `/data/`. The app asks for it as `LISTED_COMPANIES_FILE`. */
export const LISTED_FILE = "listed-companies.json";

/**
 * Builds the file of the page `/companies`: the companies that the sitemap lists, each with the one
 * ticker of its address. It has the schema of `companies.json`, so the app reads both files the same
 * way. The page needs no `screener.json` to tell which company is active.
 *
 * @param {{ schema_version: number, columns: { cik: string[], name: string[], tickers: string[][] } }} companies
 *   The content of `companies.json`.
 * @param {Parameters<typeof listedCompanies>[1]} screener The content of `screener.json`.
 */
export function buildListedFile(companies, screener) {
	const { cik: ciks, name: names } = companies.columns;
	const nameByCik = new Map(ciks.map((cik, index) => [cik, names[index]]));
	const listed = listedCompanies(companies, screener);
	return {
		schema_version: companies.schema_version,
		columns: {
			cik: listed.map(({ cik }) => cik),
			name: listed.map(({ cik }) => nameByCik.get(cik)),
			tickers: listed.map(({ symbol }) => [symbol]),
		},
	};
}
