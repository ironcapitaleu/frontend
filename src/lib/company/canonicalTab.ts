import type { CompanyFile } from "./companyFile";
import { segmentAxes } from "./segmentAxes";
import { breakdownPage, type CompanyTab, statementPage } from "./tabs";

/**
 * Returns the page that a search engine lists for `tab`. That is `tab` itself, with two exceptions.
 * `/income-statement` shows the same as `/financials`. A breakdown shows the same as `/segments` if it
 * is the first one of the company, or if the company does not report it. Without a `file`, only the
 * business segments count as the first one.
 */
export function canonicalTab(
	tab: CompanyTab,
	file: CompanyFile | null,
): CompanyTab {
	if (tab.segment === "income-statement") return statementPage("income");
	if (tab.breakdown === undefined) return tab;
	if (file === null) {
		return tab.breakdown === "business"
			? breakdownPage("business", ["business"])
			: tab;
	}
	return breakdownPage(tab.breakdown, segmentAxes(file.segments));
}
