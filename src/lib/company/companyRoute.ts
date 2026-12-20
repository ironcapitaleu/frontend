import { Ticker } from "../domain/ticker";
import {
	type CompanyTab,
	findTab,
	PERIOD_PARAM,
	type PeriodView,
	parsePeriodView,
	tabPath,
} from "./tabs";

/**
 * What the company page shows for one URL, before it loads any data.
 *
 * - `missingCompany`: the symbol is not a valid ticker.
 * - `missingTab`: no tab has the tab segment.
 * - `redirect`: the URL names a tab in another spelling, such as
 *   `Financials`, or a tab that waits for data, such as `valuation`. The page
 *   replaces the URL with `to`, the tab's own URL.
 * - `show`: the URL is the tab's own URL.
 */
export type CompanyRoute =
	| { readonly kind: "missingCompany" }
	| { readonly kind: "missingTab"; readonly symbol: string }
	| { readonly kind: "redirect"; readonly to: string }
	| {
			readonly kind: "show";
			readonly ticker: Ticker;
			readonly tab: CompanyTab;
			readonly period: PeriodView;
	  };

/**
 * Reads the `:symbol` and `:tab` parts and the query of a company page URL
 * into the {@link CompanyRoute} the page shows. A redirect keeps the
 * quarterly view when the tab has the period switch.
 */
export function companyRoute(
	symbol: string,
	segment: string | undefined,
	search: URLSearchParams,
): CompanyRoute {
	if (!Ticker.isValid(symbol)) {
		return { kind: "missingCompany" };
	}
	const tab = findTab(segment);
	if (tab === null) {
		return { kind: "missingTab", symbol };
	}
	const period = parsePeriodView(search);
	if ((segment ?? null) !== tab.segment) {
		return { kind: "redirect", to: tabPath(symbol, tab, period) };
	}
	return { kind: "show", ticker: Ticker.parse(symbol), tab, period };
}

/**
 * The query of a company page URL for a view of the period switch. The
 * annual view is the default, so it has an empty query.
 */
export function periodQuery(view: PeriodView): Record<string, string> {
	return view === "quarterly" ? { [PERIOD_PARAM]: view } : {};
}
