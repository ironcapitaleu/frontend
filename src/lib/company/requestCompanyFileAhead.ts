import { companyFilePath, GOLD_FILES_URL } from "./goldFilePaths";
import { servedCompany } from "./servedCompany";

/**
 * Asks the browser for the file of the company that the host named in `page`, before the app
 * starts. The app requests the same address later and gets this answer. It does nothing on a page
 * without a company.
 */
export function requestCompanyFileAhead(page: Document): void {
	const company = servedCompany(page);
	if (company === null) return;
	const link = page.createElement("link");
	link.setAttribute("rel", "preload");
	link.setAttribute("as", "fetch");
	// The browser hands the answer only to a request of the same mode, and `fetch` uses this one.
	link.setAttribute("crossorigin", "anonymous");
	link.setAttribute(
		"href",
		`${GOLD_FILES_URL}/${companyFilePath(company.cik)}`,
	);
	page.head.append(link);
}
