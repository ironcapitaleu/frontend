import { matchPath } from "react-router";

import { PROFILE_PATH } from "../account/paths";
import { pageTicker } from "../company/search";
import type { CompanyListing } from "../company/source";
import { findTab, tabPath } from "../company/tabs";
import type { TabKey } from "../company/types";
import { Ticker } from "../domain/ticker";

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
			"The principles behind Arkadic, and how we think about businesses and security analysis.",
	},
	"/contact": {
		title: "Contact | Arkadic",
		description: "Send a message to Arkadic.",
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
	"/sitemap": {
		title: "Sitemap | Arkadic",
		description: "Every page of Arkadic in one list.",
	},
};

/** The title of each page that a visitor can open and a search engine must not list, by path. */
export const PRIVATE_PAGE_TITLES: Readonly<Record<string, string>> = {
	"/login": "Sign In | Arkadic",
	"/auth/confirm": "Confirm Your Email | Arkadic",
	[PROFILE_PATH]: "Account | Arkadic",
};

/** What each tab of the company page shows, for its title and its description. */
const TAB_TEXTS: Readonly<Record<TabKey, { title: string; shows: string }>> = {
	overview: {
		title: "Financials and SEC Filings",
		shows: "Revenue, margins, free cash flow, and debt",
	},
	financials: {
		title: "Income Statement, Balance Sheet, and Cash Flow",
		shows: "Income statement, balance sheet, and cash flow statement",
	},
	segments: {
		title: "Revenue by Segment",
		shows: "Revenue by segment, product, and region",
	},
	shareholderReturns: {
		title: "Dividends and Buybacks",
		shows: "Dividends, share buybacks, and share count",
	},
	capitalStructure: {
		title: "Capital Structure",
		shows: "Debt, equity, and shares",
	},
	filings: { title: "SEC Filings", shows: "The list of SEC filings" },
};

const COMPANY_NOT_FOUND = hiddenHead("Company Not Found | Arkadic");
const PAGE_NOT_FOUND = hiddenHead("Page Not Found | Arkadic");

/**
 * Returns the symbol and the tab segment of a company page address, or `null`
 * for any other address.
 */
export function companyAddress(
	pathname: string,
): { readonly symbol: string; readonly segment: string | undefined } | null {
	const params = matchPath("/companies/:symbol/:tab?", pathname)?.params;
	return params?.symbol === undefined
		? null
		: { symbol: params.symbol, segment: params.tab };
}

/**
 * Returns the head of a page that is not a company page. An address without a
 * page gets the "not found" head. Like the router, it ignores the case and a
 * slash at the end.
 */
export function pageHead(pathname: string): PageHead {
	const path = pathname.toLowerCase().replace(/\/+$/, "") || "/";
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
 */
export function companyHead(
	symbol: string,
	segment: string | undefined,
	listings: readonly CompanyListing[] | null,
): PageHead {
	const ticker = Ticker.tryParse(symbol);
	if (ticker === null) {
		return COMPANY_NOT_FOUND;
	}
	const tab = findTab(segment);
	if (tab === null) {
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
	const listing = listings.find(
		({ cik, tickers }) =>
			cik === ticker.value || tickers.includes(ticker.value),
	);
	if (listing === undefined) {
		return COMPANY_NOT_FOUND;
	}
	const pageSymbol = pageTicker(listing) ?? listing.cik;
	const company = `${listing.name} (${pageTicker(listing) ?? `CIK ${listing.cik}`})`;
	const texts = TAB_TEXTS[tab.key];
	return {
		title: `${company} ${texts.title} | Arkadic`,
		description: `${texts.shows} of ${company}, from its filings with the SEC.`,
		canonical: `${CANONICAL_ORIGIN}${tabPath(pageSymbol, tab)}`,
		indexable: true,
	};
}

/** A head that asks search engines not to list the page. */
function hiddenHead(title: string): PageHead {
	return { title, description: null, canonical: null, indexable: false };
}
