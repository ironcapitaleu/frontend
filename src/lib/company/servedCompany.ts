import { isCik } from "../domain/cik";

/** The name of the meta tag in which the function of the company pages names the company. */
export const SERVED_COMPANY_META = "arkadic-company";

/** The company of the address that the host answered. */
export interface ServedCompany {
	/** The symbol of the address in upper case, such as `AAPL`. */
	readonly symbol: string;
	readonly cik: string;
}

/** Writes `company` as the content of the meta tag. A symbol holds no space. */
export function servedCompanyContent({ symbol, cik }: ServedCompany): string {
	return `${symbol} ${cik}`;
}

/**
 * Reads the company that the host wrote into `page`. With it, the app loads the company file at
 * once and does not wait for the list of companies.
 *
 * @returns `null` if the host wrote none, such as on the home page or without the function.
 */
export function servedCompany(page: ParentNode): ServedCompany | null {
	const content = page
		.querySelector(`meta[name="${SERVED_COMPANY_META}"]`)
		?.getAttribute("content");
	const [symbol, cik] = content?.split(" ") ?? [];
	return symbol && isCik(cik) ? { symbol, cik } : null;
}
