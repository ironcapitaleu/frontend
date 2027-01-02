import { companyFilePath, GOLD_FILES_URL, LAYOUTS_FILE } from "./goldFilePaths";
import { servedCompany } from "./servedCompany";

/** The end of an address that opens the Financials tab. `tabs.ts` is too large for the early script. */
const OPENS_FINANCIALS =
	/\/(financials|income-statement|balance-sheet|cash-flow)\/?$/i;

/**
 * Asks the browser for the files that the company page at `path` needs, before the app starts: the
 * file of the company that the host named in `page`, and on the Financials tab the rows of the
 * statements. The app requests the same addresses later and gets these answers. It does nothing on a
 * page without a company.
 */
export function requestCompanyFilesAhead(page: Document, path: string): void {
	const company = servedCompany(page);
	if (company === null) return;
	requestAhead(page, companyFilePath(company.cik));
	if (OPENS_FINANCIALS.test(path)) requestAhead(page, LAYOUTS_FILE);
}

/** Adds a link to `page` that loads `file` of the gold files. */
function requestAhead(page: Document, file: string): void {
	const link = page.createElement("link");
	link.setAttribute("rel", "preload");
	link.setAttribute("as", "fetch");
	// The browser hands the answer only to a request of the same mode, and `fetch` uses this one.
	link.setAttribute("crossorigin", "anonymous");
	link.setAttribute("href", `${GOLD_FILES_URL}/${file}`);
	page.head.append(link);
}
