import { canonicalTab } from "../company/canonicalTab";
import { matchPath } from "react-router";

import { API_KEYS_PATH, PROFILE_PATH, USAGE_PATH } from "../account/paths";
import type { CompanyFile } from "../company/companyFile";
import { pageSymbol, pageTicker } from "../company/search";
import type { FiledListing } from "../company/source";
import { findTab, tabPath } from "../company/tabs";
import { Ticker } from "../domain/ticker";
import { tabTexts } from "./tabTexts";

/** The origin that every canonical link names, on each host that serves the app. */
export const CANONICAL_ORIGIN = "https://arkadic.com";

/** What the `<head>` of the document says about one page. */
export interface PageHead {
	/** The text of the browser tab and of a search result. */
	readonly title: string;
	/** The text under the title in a search result, or `null` for a page without one. */
	readonly description: string | null;
	/** The one address of the page, or `null` for a page that has none. */
	readonly canonical: string | null;
	/** Whether a search engine can list the page. */
	readonly indexable: boolean;
}

/** The title and the description of a page with a fixed address. */
interface PageTexts {
	readonly title: string;
	readonly description: string;
}

/**
 * The texts of every page of the sitemap, by path. `pageHead.test.ts` fails if
 * the paths differ from `SITEMAP_MEMBERS`.
 */
export const PUBLIC_PAGE_TEXTS: Readonly<Record<string, PageTexts>> = {
	"/": {
		title: "Arkadic: Company Financials from SEC Filings",
		description:
			"Research businesses with figures from their SEC filings. Find a company by name, ticker, or CIK.",
	},
	"/about": {
		title: "About | Arkadic",
		description:
			"The facts about a company, with their sources. How a figure comes from a report, and what is still missing.",
	},
	"/contact": {
		title: "Contact | Arkadic",
		description: "Arkadic is based in Zürich, Switzerland.",
	},
	"/privacy": {
		title: "Privacy Policy | Arkadic",
		description:
			"The personal data that Arkadic collects, why we collect it, and your rights.",
	},
	"/screener": {
		title: "Stock Screener | Arkadic",
		description:
			"Filter and sort companies by revenue, margins, cash flow, and debt from their SEC filings.",
	},
	"/side-by-side": {
		title: "Compare Companies Side by Side | Arkadic",
		description:
			"Compare the revenue, income, and cash flow of several companies in one chart, from their SEC filings.",
	},
	"/companies": {
		title: "Companies from A to Z | Arkadic",
		description:
			"Each active company that has a ticker and files reports with the SEC, by name, with a link to its page.",
	},
	"/sitemap": {
		title: "Sitemap | Arkadic",
		description: "The main pages of Arkadic in one list.",
	},
};

/** The title of each page that a visitor can open and a search engine must not list, by path. */
export const PRIVATE_PAGE_TITLES: Readonly<Record<string, string>> = {
	"/login": "Sign In | Arkadic",
	"/auth/confirm": "Sign In on This Device | Arkadic",
	"/oauth/consent": "Allow Access | Arkadic",
	[PROFILE_PATH]: "Account | Arkadic",
	[API_KEYS_PATH]: "API Keys | Arkadic",
	[USAGE_PATH]: "API Usage | Arkadic",
};

const COMPANY_NOT_FOUND = hiddenHead("Company Not Found | Arkadic");
const PAGE_NOT_FOUND = hiddenHead("Page Not Found | Arkadic");

/**
 * Returns the symbol and the tab segment of a company page address, or `null`
 * for any other address. The segment of a breakdown has two parts, such as `segments/products`.
 */
export function companyAddress(
	pathname: string,
): { readonly symbol: string; readonly segment: string | undefined } | null {
	const params = matchPath(
		"/companies/:symbol/:tab?/:part?",
		decodedPath(pathname),
	)?.params;
	return params?.symbol === undefined
		? null
		: { symbol: params.symbol, segment: tabSegment(params) };
}

/** Joins the parts of the address after the symbol, such as `segments/products`. */
export function tabSegment({
	tab,
	part,
}: {
	tab?: string;
	part?: string;
}): string | undefined {
	return part === undefined ? tab : `${tab}/${part}`;
}

/**
 * Returns the head of a page that is not a company page. An address without a
 * page gets the "not found" head. Like the router, it ignores the case and a
 * slash at the end.
 */
export function pageHead(pathname: string): PageHead {
	const path = decodedPath(pathname).toLowerCase().replace(/\/+$/, "") || "/";
	if (Object.hasOwn(PUBLIC_PAGE_TEXTS, path)) {
		return {
			...PUBLIC_PAGE_TEXTS[path],
			canonical: `${CANONICAL_ORIGIN}${path}`,
			indexable: true,
		};
	}
	return Object.hasOwn(PRIVATE_PAGE_TITLES, path)
		? hiddenHead(PRIVATE_PAGE_TITLES[path])
		: PAGE_NOT_FOUND;
}

/**
 * Returns the head of a company page.
 *
 * Every ticker of a company, and its CIK, lead to the same canonical address:
 * the one with the first valid ticker, or the CIK if it has none. While the
 * list is `null`, because it loads or failed to load, the title names the
 * symbol and the head has no canonical address.
 *
 * A page that shows the same as another one, such as `/income-statement`, has the head of that page
 * (see `canonicalTab`).
 *
 * The title names the figures that `file` holds. While it is `null`, because it
 * loads or failed to load, it names the tab in general words.
 */
export function companyHead(
	symbol: string,
	segment: string | undefined,
	listings: readonly FiledListing[] | null,
	file: CompanyFile | null,
): PageHead {
	const ticker = Ticker.tryParse(symbol);
	if (ticker === null) {
		return COMPANY_NOT_FOUND;
	}
	const opened = findTab(segment);
	if (opened === null) {
		return PAGE_NOT_FOUND;
	}
	if (listings === null) {
		return {
			title: `${ticker.value} | Arkadic`,
			description: null,
			canonical: null,
			indexable: true,
		};
	}
	// If two companies list one ticker, the page shows the last one, so this does too.
	const listing = listings
		.filter(
			({ cik, tickers }) =>
				cik === ticker.value || tickers.includes(ticker.value),
		)
		.at(-1);
	if (listing === undefined) {
		return COMPANY_NOT_FOUND;
	}
	const company = `${listing.filedName} (${pageTicker(listing) ?? `CIK ${listing.cik}`})`;
	const tab = canonicalTab(opened, file);
	const texts = tabTexts(
		tab.key,
		company,
		file,
		tab.statement ?? tab.breakdown,
	);
	return {
		title: `${company} ${texts.title} | Arkadic`,
		description: texts.description,
		canonical: `${CANONICAL_ORIGIN}${tabPath(pageSymbol(listing), tab)}`,
		indexable: true,
	};
}

/** A head that asks search engines not to list the page. */
function hiddenHead(title: string): PageHead {
	return { title, description: null, canonical: null, indexable: false };
}

/**
 * Returns the path as the router matches it: without percent-encoding, except
 * for an encoded slash, or unchanged if it is malformed.
 */
function decodedPath(pathname: string): string {
	try {
		return pathname
			.split("/")
			.map((part) => decodeURIComponent(part).replaceAll("/", "%2F"))
			.join("/");
	} catch {
		return pathname;
	}
}
