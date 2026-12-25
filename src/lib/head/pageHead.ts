import { matchPath } from "react-router";

import { PROFILE_PATH } from "../account/paths";
import { pageSymbol, pageTicker } from "../company/search";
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
	"/sitemap": {
		title: "Sitemap | Arkadic",
		description: "The main pages of Arkadic in one list.",
	},
};

/** The title of each page that a visitor can open and a search engine must not list, by path. */
export const PRIVATE_PAGE_TITLES: Readonly<Record<string, string>> = {
	"/login": "Sign In | Arkadic",
	"/auth/confirm": "Sign In on This Device | Arkadic",
	[PROFILE_PATH]: "Account | Arkadic",
};

/** The texts of each tab of the company page. `describe` takes the name of the company with its ticker. */
const TAB_TEXTS: Readonly<
	Record<TabKey, { title: string; describe: (company: string) => string }>
> = {
	overview: {
		title: "Financials and SEC Filings",
		describe: fromFilings("Revenue, margins, free cash flow, and debt"),
	},
	financials: {
		title: "Income Statement, Balance Sheet, and Cash Flow",
		describe: fromFilings(
			"Income statement, balance sheet, and cash flow statement",
		),
	},
	segments: {
		title: "Revenue by Segment",
		describe: fromFilings("Revenue by segment, product, and region"),
	},
	shareholderReturns: {
		title: "Dividends and Buybacks",
		describe: fromFilings("Dividends, share buybacks, and share count"),
	},
	capitalStructure: {
		title: "Capital Structure",
		describe: fromFilings("Debt, equity, and shares"),
	},
	filings: {
		title: "SEC Filings",
		describe: (company) => `The SEC filings of ${company} that Arkadic reads.`,
	},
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
	const params = matchPath(
		"/companies/:symbol/:tab?",
		decodedPath(pathname),
	)?.params;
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
	const company = `${listing.name} (${pageTicker(listing) ?? `CIK ${listing.cik}`})`;
	const texts = TAB_TEXTS[tab.key];
	return {
		title: `${company} ${texts.title} | Arkadic`,
		description: texts.describe(company),
		canonical: `${CANONICAL_ORIGIN}${tabPath(pageSymbol(listing), tab)}`,
		indexable: true,
	};
}

/** Returns a description that names what a tab shows and where the figures come from. */
function fromFilings(shows: string): (company: string) => string {
	return (company) => `${shows} of ${company}, from its filings with the SEC.`;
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
