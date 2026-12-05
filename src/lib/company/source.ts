import type { Ticker } from "../domain/ticker";
import type { CompanyFile } from "./companyFile";

/** One company of the company list: what the home search needs to find it and open its page. */
export interface CompanyListing {
	/** The CIK of ten digits, such as `0000320193`. */
	readonly cik: string;
	/** The name as the filings write it, such as `Apple Inc.` or `MICROSOFT CORP`. */
	readonly name: string;
	/** The tickers of the company, main ticker first. The list is empty for a company without a ticker. */
	readonly tickers: readonly string[];
}

/**
 * The app's port for the company file of one company, in the app's own types.
 * The layout of the gold files never crosses this boundary.
 *
 * The file adapter (`fileCompanySource`) reads `companies.json` and
 * `companies/{cik}.json`. Test fakes (`always{Behaviour}CompanySource`)
 * implement the same interface with fixed behaviour.
 */
export interface CompanySource {
	/**
	 * Resolves the five sections of the company that `ticker` names. Any
	 * ticker of the company works, not only its main ticker. The CIK of ten
	 * digits works too, so a company without a ticker has a page.
	 *
	 * @throws MissingCompany when no company has the ticker.
	 * @throws FailedCompanyRequest when a file did not load.
	 * @throws InvalidCompanyList when `companies.json` does not match its schema.
	 * @throws UnexpectedSchemaVersion when the company file has a schema version other than 2.
	 * @throws UnequalColumnLengths when two columns of one table of the company file differ in length.
	 * @throws InvalidCompanyFile when the company file does not match its schema.
	 */
	load(ticker: Ticker): Promise<CompanyFile>;

	/**
	 * Resolves every company of the company list, in the order of the list.
	 *
	 * @throws FailedCompanyRequest when `companies.json` did not load.
	 * @throws InvalidCompanyList when `companies.json` does not match its schema.
	 */
	listCompanies(): Promise<readonly CompanyListing[]>;
}
