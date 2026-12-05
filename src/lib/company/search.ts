import { Ticker } from "../domain/ticker";
import type { CompanyListing } from "./source";

/** The most companies the home search lists for one query. */
export const MAX_MATCHES = 8;

/**
 * Finds the companies of `listings` that `query` names, for the home search.
 *
 * A company matches by ticker when one of its tickers starts with the query,
 * and by name when its name holds the query. Case does not count, and the
 * query is trimmed. Ticker matches come first, the shortest matching ticker
 * first, so an exact ticker leads. Name matches follow in the order of the
 * list. The result holds at most `limit` companies, and none for an empty
 * query.
 *
 * @example
 * matchCompanies(listings, "goo"); // Alphabet, by its ticker GOOG
 */
export function matchCompanies(
	listings: readonly CompanyListing[],
	query: string,
	limit: number = MAX_MATCHES,
): readonly CompanyListing[] {
	const needle = query.trim().toUpperCase();
	if (needle === "") {
		return [];
	}
	const byTicker: { listing: CompanyListing; length: number }[] = [];
	const byName: CompanyListing[] = [];
	for (const listing of listings) {
		const length = shortestTickerStartingWith(listing, needle);
		if (length !== null) {
			byTicker.push({ listing, length });
		} else if (listing.name.toUpperCase().includes(needle)) {
			byName.push(listing);
		}
	}
	byTicker.sort((left, right) => left.length - right.length);
	return [...byTicker.map(({ listing }) => listing), ...byName].slice(0, limit);
}

/**
 * The path of the company page of `listing`: `/companies/<ticker>` with the
 * first ticker that {@link Ticker.parse} accepts, or `/companies/<cik>` for a
 * company without such a ticker.
 */
export function companyPath(listing: CompanyListing): string {
	return `/companies/${pageSymbol(listing)}`;
}

/** The ticker that names the company on its page, or `null` for a company without a valid ticker. */
export function pageTicker(listing: CompanyListing): string | null {
	const ticker = listing.tickers.find((candidate) => Ticker.isValid(candidate));
	return ticker === undefined ? null : Ticker.parse(ticker).value;
}

function pageSymbol(listing: CompanyListing): string {
	return pageTicker(listing) ?? listing.cik;
}

function shortestTickerStartingWith(
	listing: CompanyListing,
	needle: string,
): number | null {
	const lengths = listing.tickers
		.filter((ticker) => ticker.toUpperCase().startsWith(needle))
		.map((ticker) => ticker.length);
	return lengths.length === 0 ? null : Math.min(...lengths);
}
