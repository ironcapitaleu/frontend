import { renderToStaticMarkup } from "react-dom/server";

import { CompanySummary } from "../../../components/company/CompanySummary";
import type { CompanyFile } from "../../company/companyFile";

/** Returns the HTML of the summary of a company, from the component that Storybook shows. */
export function renderSummary(file: CompanyFile): string {
	return renderToStaticMarkup(<CompanySummary file={file} />);
}
