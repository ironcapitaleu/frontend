import { Ticker } from "../domain/ticker";
import {
	type CompanyTab,
	findTab,
	type PeriodView,
	parsePeriodView,
	tabPath,
} from "./tabs";

/**
 * What the company page shows for one URL, before it loads any data.
 *
 * - `missingCompany`: the symbol is not a valid ticker.
 * - `missingTab`: no tab has the tab segment.
 * - `redirect`: the URL names the ticker or a tab in another spelling, such
 *   as `aapl` or `Financials`, or a tab that waits for data, such as
 *   `valuation`. The page replaces the URL with `to`, the tab's own URL.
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
 * into the {@link CompanyRoute} the page shows. The symbol decides first,
 * so an invalid symbol with an unknown tab is a missing company. A redirect
 * keeps the quarterly view when the tab has the period switch.
 */
export function companyRoute(
	symbol: string,
	segment: string | undefined,
	search: URLSearchParams,
): CompanyRoute {
	const ticker = Ticker.tryParse(symbol);
	if (ticker === null) {
		return { kind: "missingCompany" };
	}
	const tab = findTab(segment);
	if (tab === null) {
		return { kind: "missingTab", symbol: ticker.value };
	}
	const period = parsePeriodView(search);
	if (symbol !== ticker.value || (segment ?? null) !== tab.segment) {
		return { kind: "redirect", to: tabPath(ticker.value, tab, period) };
	}
	return { kind: "show", ticker, tab, period };
}
