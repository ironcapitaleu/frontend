import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { readableName } from "../../src/lib/company/name.ts";
import { listedCompanies } from "./companySitemap.mjs";

/** The most companies that a company page links to. */
export const LINK_COUNT = 6;

/** The placeholder that the data holds in place of a SIC code. */
const NO_INDUSTRY = "0000";

/**
 * A company that can stand in a group: its currency, and its revenue of the last four quarters.
 *
 * @typedef {{ cik: string, symbol: string, name: string, sic: string, currency: string, revenue: number | null }} GroupedCompany
 */

/**
 * Writes `same_industry` into the file of each listed company: the ticker and the name of a few
 * companies with the same SIC code and currency. So the page needs no list of all companies. A
 * company without a SIC code, or with no other company of its SIC code and currency, gets no
 * `same_industry`. A company whose file fails stays out, and the log names it, because a missing link
 * must not stop the build.
 *
 * @param {string} dataDir The folder of the gold files, such as `public/data`.
 * @param {(level: string, event: string, message: string, context: object) => void} log Writes one log event.
 * @returns {Promise<{ companies: number }>} The number of companies with links.
 */
export async function writeSameIndustry(dataDir, log) {
	const read = async (name) =>
		JSON.parse(await readFile(join(dataDir, name), "utf8"));
	const companyPath = (cik) => join("companies", `${cik}.json`);

	const screener = await read("screener.json");
	const rows = new Map(screener.columns.cik.map((cik, row) => [cik, row]));
	const grouped = [];
	for (const { cik, symbol } of listedCompanies(
		await read("companies.json"),
		screener,
	)) {
		let sic = null;
		try {
			sic = (await read(companyPath(cik))).company.sic;
		} catch (error) {
			log(
				"warn",
				"company_file_unreadable",
				"A company gets no links to its industry",
				{ cik, error: error instanceof Error ? error.message : `${error}` },
			);
		}
		if (!sic || sic === NO_INDUSTRY) continue;
		const row = rows.get(cik);
		grouped.push({
			cik,
			symbol,
			name: readableName(screener.columns.name[row]),
			sic,
			currency: screener.columns.currency[row],
			revenue: screener.columns.revenue_ttm[row],
		});
	}

	const links = nearestOfIndustry(grouped);
	for (const [cik, companies] of links) {
		const file = await read(companyPath(cik));
		file.same_industry = companies;
		await writeFile(join(dataDir, companyPath(cik)), JSON.stringify(file));
	}
	return { companies: links.size };
}

/**
 * Finds the companies that each page links to. A group holds the companies with one SIC code and one
 * currency, from the highest revenue to the lowest. A company without a revenue comes last. Each
 * company gets its neighbors in this order, up to {@link LINK_COUNT}. So the links do not all lead to
 * the few largest companies, and each company of a group gets a link.
 *
 * @param {readonly GroupedCompany[]} companies
 * @returns {Map<string, { ticker: string, name: string }[]>} The links by CIK, in the order of the group.
 */
export function nearestOfIndustry(companies) {
	const links = new Map();
	const groups = Map.groupBy(
		companies,
		({ sic, currency }) => `${sic} ${currency}`,
	);
	for (const group of groups.values()) {
		if (group.length === 1) continue;
		const ranked = group.toSorted(
			(left, right) =>
				(right.revenue ?? -Infinity) - (left.revenue ?? -Infinity) ||
				left.cik.localeCompare(right.cik),
		);
		ranked.forEach(({ cik }, place) => {
			const last = Math.max(ranked.length - LINK_COUNT - 1, 0);
			const start = Math.min(Math.max(place - LINK_COUNT / 2, 0), last);
			links.set(
				cik,
				ranked
					.slice(start, start + LINK_COUNT + 1)
					.filter((company) => company.cik !== cik)
					.map(({ symbol, name }) => ({ ticker: symbol, name })),
			);
		});
	}
	return links;
}
