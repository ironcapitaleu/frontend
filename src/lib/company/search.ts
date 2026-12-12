import { Ticker } from "../domain/ticker";
import type { CompanyListing } from "./source";

/** The most companies a company search lists for one query. */
export const MAX_MATCHES = 8;

/**
 * The group of a match: `identifier` when the query matched a ticker or the
 * CIK of the company, `name` when it matched a part of its name.
 */
export type MatchGroup = "identifier" | "name";

/** One company that a query of {@link matchCompanies} names, and how it matched. */
export interface CompanyMatch {
	readonly listing: CompanyListing;
	readonly group: MatchGroup;
	/**
	 * The ticker the row shows: the ticker that matched, or the
	 * {@link pageTicker} after a match on the CIK or the name. `null` for a
	 * company without a valid ticker.
	 */
	readonly ticker: string | null;
	/** Whether the query matched the CIK. */
	readonly byCik: boolean;
	/**
	 * The query as the match read it, in upper case: a ticker query with a
	 * dash for each dot, the digits of a CIK query without leading zeros, or
	 * the trimmed text of a name query.
	 */
	readonly needle: string;
}

/**
 * Finds the companies of `listings` that `query` names, for a company search.
 *
 * The shape of the query picks what it matches. A query of digits matches the
 * start of a CIK, with or without its leading zeros. Any other query matches
 * the start of a ticker, and a part of a name. A dot in the query reads as a
 * dash for tickers, because SEC writes a share class as `BRK-B`. Case does not
 * count, and the query is trimmed.
 *
 * Identifier matches come first: an exact ticker or CIK, then the shortest
 * ticker. Name matches follow: a name that starts with the query as a word,
 * then a name that starts with it, then a word that is it or starts with it,
 * then the rest. Equal ranks keep the order of the list. A company appears
 * once. The result holds at most `limit` matches, and none for an empty query.
 *
 * @example
 * matchCompanies(listings, "goog"); // Alphabet, shown as GOOG
 * matchCompanies(listings, "320193"); // Apple, by its CIK 0000320193
 */
export function matchCompanies(
	listings: readonly CompanyListing[],
	query: string,
	limit: number = MAX_MATCHES,
): readonly CompanyMatch[] {
	const trimmed = query.trim();
	if (trimmed === "") {
		return [];
	}
	const matches = /^[0-9]+$/.test(trimmed)
		? matchByCik(listings, trimmed)
		: matchByTickerOrName(listings, trimmed.toUpperCase());
	return matches.slice(0, limit);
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

function matchByCik(
	listings: readonly CompanyListing[],
	query: string,
): CompanyMatch[] {
	const needle = withoutLeadingZeros(query);
	if (needle === "") {
		return [];
	}
	const ranked = listings
		.filter((listing) => withoutLeadingZeros(listing.cik).startsWith(needle))
		.map((listing) => ({
			match: {
				listing,
				group: "identifier" as const,
				ticker: pageTicker(listing),
				byCik: true,
				needle,
			},
			rank: withoutLeadingZeros(listing.cik) === needle ? 0 : 1,
		}));
	return byRank(ranked);
}

function matchByTickerOrName(
	listings: readonly CompanyListing[],
	upperQuery: string,
): CompanyMatch[] {
	const tickerNeedle = upperQuery.replaceAll(".", "-");
	const byTicker: { match: CompanyMatch; rank: number }[] = [];
	const byName: { match: CompanyMatch; rank: number }[] = [];
	for (const listing of listings) {
		const ticker = matchingTicker(listing, tickerNeedle);
		if (ticker !== null) {
			byTicker.push({
				match: {
					listing,
					group: "identifier",
					ticker,
					byCik: false,
					needle: tickerNeedle,
				},
				rank: ticker === tickerNeedle ? 0 : ticker.length,
			});
		} else {
			const rank = nameRank(listing.name.toUpperCase(), upperQuery);
			if (rank !== null) {
				byName.push({
					match: {
						listing,
						group: "name",
						ticker: pageTicker(listing),
						byCik: false,
						needle: upperQuery,
					},
					rank,
				});
			}
		}
	}
	return [...byRank(byTicker), ...byRank(byName)];
}

/**
 * The ticker of `listing` that a row shows for `needle`: the ticker equal to
 * it, else the page ticker when it starts with it, else the shortest ticker
 * that starts with it. `null` when no ticker starts with it.
 */
function matchingTicker(
	listing: CompanyListing,
	needle: string,
): string | null {
	const starting = listing.tickers.filter((ticker) =>
		ticker.startsWith(needle),
	);
	if (starting.length === 0) {
		return null;
	}
	if (starting.includes(needle)) {
		return needle;
	}
	const main = pageTicker(listing);
	if (main?.startsWith(needle)) {
		return main;
	}
	return starting.reduce((shortest, ticker) =>
		ticker.length < shortest.length ? ticker : shortest,
	);
}

/**
 * The rank of a name that holds `needle`, lowest first: 0 when the name starts
 * with it as a whole word, 1 when the name starts with it, 2 when a later word
 * is it, 3 when a later word starts with it, and 4 when it sits inside a word.
 * `null` when the name does not hold it.
 */
function nameRank(upperName: string, needle: string): number | null {
	const at = upperName.indexOf(needle);
	if (at < 0) {
		return null;
	}
	const wordStart = at === 0 || !/[A-Z0-9]/.test(upperName[at - 1]);
	const wordEnd = !/[A-Z0-9]/.test(upperName[at + needle.length] ?? "");
	if (at === 0) {
		return wordEnd ? 0 : 1;
	}
	if (wordStart) {
		return wordEnd ? 2 : 3;
	}
	return 4;
}

/** The matches by rank, lowest first. Equal ranks keep the order of the list. */
function byRank(
	ranked: { match: CompanyMatch; rank: number }[],
): CompanyMatch[] {
	return ranked
		.sort((left, right) => left.rank - right.rank)
		.map(({ match }) => match);
}

function withoutLeadingZeros(digits: string): string {
	return digits.replace(/^0+/, "");
}
