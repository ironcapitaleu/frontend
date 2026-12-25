// The build runs this module in Node, which needs the extension.
import { Ticker } from "../domain/ticker.ts";
import type { CompanyListing } from "./source";

/** The most companies a company search lists for one query. */
export const MAX_MATCHES = 8;

/**
 * The places a query of digits keeps for name matches. A short query of digits
 * starts many CIKs, and without these places the CIKs fill the list.
 */
const NAME_ROOM = 3;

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
 * What a query searches: `any` picks by the shape of the query, and the other
 * scopes come from a prefix such as `cik:`.
 */
export type SearchScope = "any" | "ticker" | "cik" | "name";

/** A scope that a prefix sets: one field of a company. */
export type FieldScope = Exclude<SearchScope, "any">;

/** The prefixes a query can start with, and the scope each one sets. */
export const SCOPE_PREFIXES: Readonly<Record<string, FieldScope>> = {
	"ticker:": "ticker",
	"cik:": "cik",
	"name:": "name",
};

/** A query split into its scope and the text it searches for. */
export interface ScopedQuery {
	readonly scope: SearchScope;
	readonly text: string;
}

/**
 * Splits `query` into its scope and its text. A query that starts with a
 * prefix of {@link SCOPE_PREFIXES}, in any case, searches only that field. Any
 * other query has the scope `any`. The text is trimmed.
 */
export function scopeOf(query: string): ScopedQuery {
	const trimmed = query.trim();
	const lower = trimmed.toLowerCase();
	for (const [prefix, scope] of Object.entries(SCOPE_PREFIXES)) {
		if (lower.startsWith(prefix)) {
			return { scope, text: trimmed.slice(prefix.length).trim() };
		}
	}
	return { scope: "any", text: trimmed };
}

/**
 * `query` with its prefix set to the one of `scope`, so a chip of the search
 * footer does what typing the prefix does. The scope `any` drops the prefix.
 * The text of the query stays, with a space at its end if it had one.
 */
export function withScope(query: string, scope: SearchScope): string {
	const { text } = scopeOf(query);
	const prefix = Object.keys(SCOPE_PREFIXES).find(
		(key) => SCOPE_PREFIXES[key] === scope,
	);
	// Keeps a space the person typed last, so the next word stays apart.
	const tail = text !== "" && /\s$/.test(query) ? " " : "";
	return `${prefix ?? ""}${text}${tail}`;
}

/**
 * Finds the companies of `listings` that `query` names, for a company search.
 *
 * A prefix of {@link SCOPE_PREFIXES} limits the search to one field:
 * `ticker:`, `cik:`, or `name:`. Under `cik:`, a query that is not all digits
 * matches nothing. Without a prefix, the shape of the query picks the
 * identifier it matches. A query of digits
 * matches the start of a CIK, with or without its leading zeros. Any other
 * query matches the start of a ticker. Every query also matches a part of a
 * name, such as `180` in `180 Degree Capital`. A dot in the query reads as a
 * dash for tickers, because SEC writes a share class as `BRK-B`. Case does not
 * count, and the query is trimmed.
 *
 * Identifier matches come first: an exact ticker or CIK, then the shortest
 * ticker that starts with the query. Name matches follow, ranked by the best
 * place of the query in the name: the start of the name as a word, then the
 * start of the name, then a later word that is it or starts with it, then the
 * inside of a word. Equal ranks keep the order of the list. A company appears
 * once. The result holds at most `limit` matches, and none for an empty query.
 * Without a prefix, the CIK matches of a query of digits leave up to three
 * places for name matches, so a name such as `180 Degree Capital` shows even
 * when many CIKs start with the digits.
 */
export function matchCompanies(
	listings: readonly CompanyListing[],
	query: string,
	limit: number = MAX_MATCHES,
): readonly CompanyMatch[] {
	const { scope, text } = scopeOf(query);
	if (text === "") {
		return [];
	}
	const digits = /^[0-9]+$/.test(text);
	const upper = text.toUpperCase();
	switch (scope) {
		case "ticker":
			return matchByTickerOrName(listings, upper, {
				tickers: true,
				names: false,
			}).slice(0, limit);
		case "name":
			return matchByTickerOrName(listings, upper, {
				tickers: false,
				names: true,
			}).slice(0, limit);
		case "cik":
			return digits
				? matchByCikOrName(listings, text, { names: false }).byCik.slice(
						0,
						limit,
					)
				: [];
		case "any":
			if (digits) {
				const { byCik, byName } = matchByCikOrName(listings, text, {
					names: true,
				});
				const nameCount = Math.min(byName.length, NAME_ROOM, limit);
				return [...byCik.slice(0, limit - nameCount), ...byName].slice(
					0,
					limit,
				);
			}
			return matchByTickerOrName(listings, upper, {
				tickers: true,
				names: true,
			}).slice(0, limit);
	}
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
export function pageTicker(
	listing: Pick<CompanyListing, "tickers">,
): string | null {
	for (const candidate of listing.tickers) {
		const ticker = Ticker.tryParse(candidate);
		if (ticker !== null) {
			return ticker.value;
		}
	}
	return null;
}

/** The symbol in the address of a company page: its page ticker, or its CIK if it has none. */
export function pageSymbol(listing: CompanyListing): string {
	return pageTicker(listing) ?? listing.cik;
}

function matchByCikOrName(
	listings: readonly CompanyListing[],
	digits: string,
	fields: { readonly names: boolean },
): { byCik: CompanyMatch[]; byName: CompanyMatch[] } {
	const needle = withoutLeadingZeros(digits);
	const byCik: Ranked[] = [];
	const byName: Ranked[] = [];
	for (const listing of listings) {
		const cik = withoutLeadingZeros(listing.cik);
		if (needle !== "" && cik.startsWith(needle)) {
			byCik.push({
				match: {
					listing,
					group: "identifier",
					ticker: pageTicker(listing),
					byCik: true,
					needle,
				},
				rank: cik === needle ? 0 : 1,
			});
		} else if (fields.names) {
			const name = nameMatch(listing, digits);
			if (name !== null) byName.push(name);
		}
	}
	return { byCik: byRank(byCik), byName: byRank(byName) };
}

function matchByTickerOrName(
	listings: readonly CompanyListing[],
	upperQuery: string,
	fields: { readonly tickers: boolean; readonly names: boolean },
): CompanyMatch[] {
	const tickerNeedle = upperQuery.replaceAll(".", "-");
	const byTicker: Ranked[] = [];
	const byName: Ranked[] = [];
	for (const listing of listings) {
		const ticker = fields.tickers
			? matchingTicker(listing, tickerNeedle)
			: null;
		if (ticker !== null) {
			byTicker.push({
				match: {
					listing,
					group: "identifier",
					ticker,
					byCik: false,
					needle: tickerNeedle,
				},
				rank: tickerRank(listing, tickerNeedle),
			});
		} else if (fields.names) {
			const name = nameMatch(listing, upperQuery);
			if (name !== null) byName.push(name);
		}
	}
	return [...byRank(byTicker), ...byRank(byName)];
}

interface Ranked {
	readonly match: CompanyMatch;
	readonly rank: number;
}

function nameMatch(listing: CompanyListing, needle: string): Ranked | null {
	const hit = bestHit(listing.name, needle);
	if (hit === null) {
		return null;
	}
	return {
		match: {
			listing,
			group: "name",
			ticker: pageTicker(listing),
			byCik: false,
			needle,
		},
		rank: hit.rank,
	};
}

/**
 * The rank of a ticker match, lowest first: 0 for a ticker equal to `needle`,
 * else the length of the shortest ticker that starts with it.
 */
function tickerRank(listing: CompanyListing, needle: string): number {
	const lengths = listing.tickers
		.filter((ticker) => ticker.startsWith(needle))
		.map((ticker) => (ticker === needle ? 0 : ticker.length));
	return Math.min(...lengths);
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
 * The best place of `needle` in `text`, or `null` when `text` does not hold
 * it. Case does not count. Each place where `needle` sits gets a rank, lowest
 * first: 0 at the start of the text as a whole word, 1 at the start of the
 * text, 2 as a later whole word, 3 at the start of a later word, and 4 inside
 * a word. The lowest rank wins, and the first place wins a tie. `at` is the
 * index of the place in `text`.
 */
export function bestHit(
	text: string,
	needle: string,
): { readonly at: number; readonly rank: number } | null {
	if (needle === "") {
		return null;
	}
	const upper = text.toUpperCase();
	const upperNeedle = needle.toUpperCase();
	let best: { at: number; rank: number } | null = null;
	for (
		let at = upper.indexOf(upperNeedle);
		at >= 0;
		at = upper.indexOf(upperNeedle, at + 1)
	) {
		const rank = placeRank(upper, at, upperNeedle.length);
		if (best === null || rank < best.rank) {
			best = { at, rank };
		}
	}
	return best;
}

function placeRank(upper: string, at: number, length: number): number {
	const wordEnd = !/[A-Z0-9]/.test(upper[at + length] ?? "");
	if (at === 0) {
		return wordEnd ? 0 : 1;
	}
	if (!/[A-Z0-9]/.test(upper[at - 1])) {
		return wordEnd ? 2 : 3;
	}
	return 4;
}

/** The matches by rank, lowest first. Equal ranks keep the order of the list. */
function byRank(ranked: Ranked[]): CompanyMatch[] {
	return ranked
		.sort((left, right) => left.rank - right.rank)
		.map(({ match }) => match);
}

function withoutLeadingZeros(digits: string): string {
	return digits.replace(/^0+/, "");
}
