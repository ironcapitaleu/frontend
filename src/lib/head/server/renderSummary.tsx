import { renderToStaticMarkup } from "react-dom/server";

import { CompanySummary } from "../../../components/company/CompanySummary";
import type { CompanyFile } from "../../company/companyFile";
import type { StatementKey, TabKey } from "../../company/types";

/**
 * Returns the HTML of the summary of one tab of a company. With `statement`, it is the page of
 * that statement under Financials.
 */
export function renderSummary(
	file: CompanyFile,
	tab: TabKey,
	statement?: StatementKey,
): string {
	return renderToStaticMarkup(
		<CompanySummary file={file} tab={tab} statement={statement} />,
	);
}
