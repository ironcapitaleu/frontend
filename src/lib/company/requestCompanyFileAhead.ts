import { servedCompany } from "./servedCompany";

/**
 * The path of the company files. `fileCompanySource` reads the same path. An import of its code would
 * make this script large, so a test compares the two.
 */
const COMPANY_FILES_URL = "/data/companies";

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
	link.setAttribute("href", `${COMPANY_FILES_URL}/${company.cik}.json`);
	page.head.append(link);
}
