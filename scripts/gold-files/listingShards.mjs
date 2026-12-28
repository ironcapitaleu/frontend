import { readableName, untaggedName } from "../../src/lib/company/name.ts";
import {
	LISTING_SHARDS,
	shardOf,
} from "../../src/lib/head/server/listingShard.ts";

/**
 * Splits the list of companies into shards, so the function of the company pages reads one small
 * file and not the whole list. A shard holds the listing of a company under each of its tickers and
 * under its CIK. If two companies list one ticker, the last one keeps it, as in the app.
 *
 * @param {{ columns: { cik: string[], name: string[], tickers: string[][] } }} companies
 *   The content of `companies.json`.
 * @returns {import("../../src/lib/head/server/listingShard.ts").ListingShard[]}
 *   The shards, each at the index that `shardOf` returns.
 */
export function buildListingShards({ columns }) {
	const shards = Array.from({ length: LISTING_SHARDS }, () => ({}));
	columns.cik.forEach((cik, index) => {
		const tickers = columns.tickers[index].map((ticker) =>
			ticker.toUpperCase(),
		);
		const listing = {
			cik,
			name: readableName(columns.name[index]),
			filedName: untaggedName(columns.name[index]),
			tickers,
		};
		for (const symbol of [cik, ...tickers]) {
			shards[shardOf(symbol)][symbol] = listing;
		}
	});
	return shards;
}
