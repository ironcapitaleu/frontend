import { canonicalTab } from "../../company/canonicalTab";
import { companyPath, pageSymbol, pageTicker } from "../../company/search";
import type { FiledListing } from "../../company/source";
import type { CompanyFile } from "../../company/companyFile";
import { type CompanyTab, tabPath } from "../../company/tabs";
import { CANONICAL_ORIGIN } from "../pageHead";

/** One thing in the vocabulary of schema.org, such as a company or a website. */
export interface Thing {
	readonly "@type": string;
	readonly [property: string]: unknown;
}

const HOME_URL = `${CANONICAL_ORIGIN}/`;
const SITE_NAME = "Arkadic";

/**
 * Says what the site is called and who runs it. Google reads the site name only from the home page,
 * so no other page holds it.
 */
export const SITE_DATA: readonly Thing[] = [
	{ "@type": "WebSite", name: SITE_NAME, url: HOME_URL },
	{
		"@type": "Organization",
		name: SITE_NAME,
		url: HOME_URL,
		// Google shows a logo on a white background, so this is the mark with its own background.
		logo: `${CANONICAL_ORIGIN}/apple-touch-icon.png`,
	},
];

/**
 * Says which company a tab of the company page is about, and the path to the tab from the home page.
 * It holds only facts that the page shows, but a phone hides the CIK. The company is the subject of
 * the page, and the address belongs to the page, so no reader takes Arkadic for the site of the
 * company.
 */
export function companyData(
	listing: FiledListing,
	tab: CompanyTab,
	file: CompanyFile | null,
): readonly Thing[] {
	const listed = canonicalTab(tab, file);
	const ticker = pageTicker(listing);
	const pageUrl = `${CANONICAL_ORIGIN}${tabPath(pageSymbol(listing), listed)}`;
	return [
		{
			"@type": "WebPage",
			url: pageUrl,
			about: {
				"@type": "Corporation",
				name: listing.filedName,
				// `tickerSymbol` of schema.org also needs the exchange, and a listing holds none.
				identifier: [
					identifier("CIK", listing.cik),
					...(ticker === null ? [] : [identifier("ticker", ticker)]),
				],
			},
		},
		breadcrumbs(listing, listed, pageUrl),
	];
}

function identifier(propertyID: string, value: string): Thing {
	return { "@type": "PropertyValue", propertyID, value };
}

function breadcrumbs(
	listing: FiledListing,
	tab: CompanyTab,
	pageUrl: string,
): Thing {
	const steps = [
		{ name: SITE_NAME, item: HOME_URL },
		{
			name: listing.filedName,
			item: `${CANONICAL_ORIGIN}${companyPath(listing)}`,
		},
		...(tab.segment === null ? [] : [{ name: tab.label, item: pageUrl }]),
	];
	return {
		"@type": "BreadcrumbList",
		itemListElement: steps.map((step, index) => ({
			"@type": "ListItem",
			position: index + 1,
			...step,
		})),
	};
}
