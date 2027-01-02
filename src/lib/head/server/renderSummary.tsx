import { renderToStaticMarkup } from "react-dom/server";

import { CompanySummary } from "../../../components/company/CompanySummary";
import type { CompanyFile } from "../../company/companyFile";
import type { TabPart } from "../../company/tabs";
import type { TabKey } from "../../company/types";

/**
 * Returns the HTML of the summary of one tab of a company. With `part`, it is the page of
 * that statement or breakdown.
 */
export function renderSummary(
	file: CompanyFile,
	tab: TabKey,
	part?: TabPart,
): string {
	return renderToStaticMarkup(
		<CompanySummary file={file} tab={tab} part={part} />,
	);
}
