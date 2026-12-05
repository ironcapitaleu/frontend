import type { Ticker } from "../domain/ticker";
import type { CompanyFile } from "./companyFile";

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
	 * ticker of the company works, not only its main ticker.
	 *
	 * @throws MissingCompany when no company has the ticker.
	 * @throws FailedCompanyRequest when a file did not load.
	 * @throws InvalidCompanyList when `companies.json` does not match its schema.
	 * @throws UnexpectedSchemaVersion when the company file has a schema version other than 1.
	 * @throws UnequalColumnLengths when two columns of one table of the company file differ in length.
	 * @throws InvalidCompanyFile when the company file does not match its schema.
	 */
	load(ticker: Ticker): Promise<CompanyFile>;
}
