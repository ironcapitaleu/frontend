import type { Assert, SameMembers } from "../types";
import type { SwitchAxis } from "./segmentAxes";
import type { StatementKey, TabKey } from "./types";

/** One page under `/companies/:symbol`: a tab, a statement of Financials, or a breakdown of Segments. */
export interface CompanyTab {
	readonly key: TabKey;
	/** The part of the URL after the symbol, such as `segments/products`, or `null` for Overview. */
	readonly segment: string | null;
	readonly label: string;
	/** Whether the tab shows the Annual / Quarterly switch above its cards. */
	readonly hasPeriodSwitch: boolean;
	/** The statement that the address opens, on a page of {@link STATEMENT_PAGES}. */
	readonly statement?: StatementKey;
	/** The breakdown that the address opens, on a page of {@link BREAKDOWN_PAGES}. */
	readonly breakdown?: SwitchAxis;
}

/** What a page shows alone: one statement of Financials, or one breakdown of Segments. */
export type TabPart = StatementKey | SwitchAxis;

/**
 * The six tabs of the company page, in the order of the tab strip. The list
 * copies the URL table in DESIGN.md §8. A change to the order is a design
 * change, because it renumbers every card title.
 */
export const COMPANY_TABS = [
	{ key: "overview", segment: null, label: "Overview", hasPeriodSwitch: true },
	{
		key: "financials",
		segment: "financials",
		label: "Financials",
		hasPeriodSwitch: true,
	},
	{
		key: "segments",
		segment: "segments",
		label: "Segments",
		hasPeriodSwitch: false,
	},
	{
		key: "shareholderReturns",
		segment: "returns",
		label: "Shareholder returns",
		hasPeriodSwitch: false,
	},
	{
		key: "capitalStructure",
		segment: "capital",
		label: "Capital structure",
		hasPeriodSwitch: false,
	},
	{
		key: "filings",
		segment: "filings",
		label: "Filings",
		hasPeriodSwitch: false,
	},
] as const satisfies readonly CompanyTab[];

// Fails the type check when `COMPANY_TABS` misses a `TabKey` or names one that does not exist.
export type TabKeysListed = Assert<
	SameMembers<TabKey, (typeof COMPANY_TABS)[number]["key"]>
>;

const FINANCIALS = COMPANY_TABS[1];

/**
 * The page of each statement under the Financials tab. Every page shows that tab, opened at its
 * statement. The income statement is the first statement of `/financials`, so its page is the tab itself.
 */
const STATEMENT_PAGES: Readonly<Record<StatementKey, CompanyTab>> = {
	income: FINANCIALS,
	balance: {
		...FINANCIALS,
		segment: "balance-sheet",
		label: "Balance sheet",
		statement: "balance",
	},
	cashFlow: {
		...FINANCIALS,
		segment: "cash-flow",
		label: "Cash flow",
		statement: "cashFlow",
	},
};

/** A second address of `/financials`, for a reader who types the name of the statement. */
const INCOME_STATEMENT: CompanyTab = {
	...FINANCIALS,
	segment: "income-statement",
};

const SEGMENTS = COMPANY_TABS[2];

/**
 * The page of each breakdown under the Segments tab. Every page shows that tab, opened at its
 * breakdown. `/segments` opens the first breakdown that the company reports.
 */
const BREAKDOWN_PAGES: Readonly<Record<SwitchAxis, CompanyTab>> = {
	business: {
		...SEGMENTS,
		segment: "segments/business",
		breakdown: "business",
	},
	geographic: {
		...SEGMENTS,
		segment: "segments/geographic",
		label: "Geographic segments",
		breakdown: "geographic",
	},
	product: {
		...SEGMENTS,
		segment: "segments/products",
		label: "Products",
		breakdown: "product",
	},
};

/** Every page that an address under `/companies/:symbol` can name. */
const PAGES: readonly CompanyTab[] = [
	...COMPANY_TABS,
	STATEMENT_PAGES.balance,
	STATEMENT_PAGES.cashFlow,
	INCOME_STATEMENT,
	...Object.values(BREAKDOWN_PAGES),
];

/** Returns the page that opens Financials at `statement`. */
export function statementPage(statement: StatementKey): CompanyTab {
	return STATEMENT_PAGES[statement];
}

/**
 * Returns the page that opens Segments at `breakdown`. `axes` are the breakdowns that the company
 * reports. The first one is what `/segments` opens, so its page is the tab itself.
 */
export function breakdownPage(
	breakdown: SwitchAxis,
	axes: readonly SwitchAxis[],
): CompanyTab {
	return axes.indexOf(breakdown) > 0 ? BREAKDOWN_PAGES[breakdown] : SEGMENTS;
}

/**
 * The segments that name Overview: `overview` itself, and the tabs that wait
 * for data (DESIGN.md §8 "Waits for Data"). The page redirects each one to
 * Overview.
 */
const SEGMENTS_OF_OVERVIEW: ReadonlySet<string> = new Set([
	"overview",
	"valuation",
	"relationships",
	"management",
]);

/** The view of the Annual / Quarterly switch. */
export type PeriodView = "annual" | "quarterly";

/** The query parameter that holds the {@link PeriodView}, as in `?period=quarterly`. */
export const PERIOD_PARAM = "period";

/**
 * Finds the tab for the `:tab` part of a company page URL. No segment means
 * Overview. The segment of a statement, such as `balance-sheet`, gives the
 * Financials tab with that segment. A breakdown has two parts in the URL, such as
 * `segments/products`, and gives the Segments tab with that segment. The match ignores case. The segments of
 * {@link SEGMENTS_OF_OVERVIEW} also name Overview. The page redirects such a
 * segment to the tab's own URL, so compare the result's `segment` with the
 * input to tell the two apart.
 *
 * @returns the tab, or `null` when no tab has this segment.
 */
export function findTab(segment: string | undefined): CompanyTab | null {
	const lowered = segment?.toLowerCase() ?? null;
	const wanted =
		lowered !== null && SEGMENTS_OF_OVERVIEW.has(lowered) ? null : lowered;
	return PAGES.find((tab) => tab.segment === wanted) ?? null;
}

/**
 * Reads the view of the period switch from the query of a company page URL.
 * `?period=quarterly` gives `quarterly`. Any other query gives `annual`.
 */
export function parsePeriodView(search: URLSearchParams): PeriodView {
	return search.get(PERIOD_PARAM) === "quarterly" ? "quarterly" : "annual";
}

/**
 * The query of a company page URL for a view of the period switch, the
 * reverse of {@link parsePeriodView}. The annual view is the default, so it
 * has an empty query.
 */
export function periodQuery(view: PeriodView): Record<string, string> {
	return view === "quarterly" ? { [PERIOD_PARAM]: view } : {};
}

/**
 * Builds the URL of one tab of a company page, such as
 * `/companies/AAPL/returns`. Overview has no segment, so its URL is
 * `/companies/AAPL`. A tab with the period switch carries the quarterly view
 * as `?period=quarterly`, so the view holds between Overview and Financials.
 * The tab strip links with it, and the page redirects to it.
 */
export function tabPath(
	symbol: string,
	tab: CompanyTab,
	period: PeriodView = "annual",
): string {
	const base = `/companies/${symbol}`;
	const path = tab.segment === null ? base : `${base}/${tab.segment}`;
	const query = new URLSearchParams(
		tab.hasPeriodSwitch ? periodQuery(period) : {},
	).toString();
	return query === "" ? path : `${path}?${query}`;
}
