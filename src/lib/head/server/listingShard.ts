import type { CompanyListing } from "../../company/source";

/**
 * The number of files that the build splits the list of companies into. It is a prime, because
 * {@link shardOf} fills the shards unevenly for a number such as 64.
 */
export const LISTING_SHARDS = 61;

/** One part of the list of companies: each listing under every ticker of the company and under its CIK. */
export type ListingShard = Readonly<Record<string, CompanyListing>>;

/**
 * Returns the number of the shard that holds `symbol`, a ticker in upper case or a CIK. The build
 * writes the shards and the function of the company pages reads them, so both use this rule.
 */
export function shardOf(symbol: string): number {
	let hash = 0;
	for (const char of symbol) {
		hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
	}
	return hash % LISTING_SHARDS;
}

/** Returns the path under which the site serves the shard with this number. */
export function shardPath(shard: number): string {
	return `/data/listings/${shard}.json`;
}
