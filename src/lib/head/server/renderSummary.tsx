import { renderToStaticMarkup } from "react-dom/server";

import { CompanySummary } from "../../../components/company/CompanySummary";
import type { CompanyFile } from "../../company/companyFile";
import type { TabKey } from "../../company/types";

/** Returns the HTML of the summary of one tab of a company. */
export function renderSummary(file: CompanyFile, tab: TabKey): string {
	return renderToStaticMarkup(<CompanySummary file={file} tab={tab} />);
}
