import type { Ticker } from "../domain/ticker";
import type { CompanyFile, CompanyOrigins } from "./companyFile";
import type { StatementLayouts } from "./statementLayouts";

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
	 * Resolves the sections of the company that `ticker` names. Any
	 * ticker of the company works, not only its main ticker. The CIK of ten
	 * digits works too, so a company without a ticker has a page.
	 *
	 * @throws MissingCompany when no company has the ticker.
	 * @throws FailedCompanyRequest when a file did not load.
	 * @throws InvalidCompanyList when `companies.json` does not match its schema.
	 * @throws UnexpectedSchemaVersion when the company file has a schema version other than 2, 3, or 4.
	 * @throws UnequalColumnLengths when two columns of one table of the company file differ in length.
	 * @throws InvalidCompanyFile when the company file does not match its schema.
	 */
	load(ticker: Ticker): Promise<CompanyFile>;
}

/** One company of a list: its CIK, its name, and its tickers. */
export interface CompanyListing {
	/** The CIK of ten digits, such as `0000320193`. */
	readonly cik: string;
	/** The name in the form of `readableName`, such as `APPLOVIN CORP` for the filed `AppLovin Corp`. */
	readonly name: string;
	/**
	 * The tickers of the company in upper case, main ticker first. `companies.json` gives every
	 * ticker, and an empty list for a company without one. `listed-companies.json` gives only the
	 * ticker of the address.
	 */
	readonly tickers: readonly string[];
}

/** A company of the list, with its name in the filed case. */
export interface FiledListing extends CompanyListing {
	/** The name in the form of `untaggedName`, such as `AppLovin Corp`. */
	readonly filedName: string;
}

/**
 * The app's port for a list of companies. The provider holds two: every company
 * that has a company file, and only the active companies with a ticker. The file
 * adapter (`fileCompanySource`) reads each list from its own file. Test fakes
 * (`always{Behaviour}CompanyListSource`) implement the same interface.
 */
export interface CompanyListSource {
	/**
	 * Resolves every company of the list, in its order.
	 *
	 * @throws FailedCompanyRequest when the file did not load.
	 * @throws InvalidCompanyList when the file does not match its schema.
	 */
	list(): Promise<readonly FiledListing[]>;
}

/**
 * The app's port for the origins of the values of one company: the filed facts
 * and the rules behind them. A page needs them only when a reader opens the
 * facts of a value or saves a chart that names its filings, so they can be
 * in a separate facts file. The file adapter (`fileCompanySource`) reads them
 * from the place that `CompanyFile.facts` names.
 */
export interface ValueOriginSource {
	/**
	 * Resolves the origins of the company of `file`. Each list is empty for a
	 * company whose facts are not known.
	 *
	 * @throws FailedCompanyRequest when the facts file did not load.
	 * @throws InvalidCompanyFile when the facts file does not match its schema or does
	 * not hold the company.
	 * @throws UnequalColumnLengths when two columns of the facts file differ in length.
	 */
	origins(file: CompanyFile): Promise<CompanyOrigins>;
}

/**
 * The app's port for the statement rows of each industry template. The file
 * adapter (`fileCompanySource`) reads `layouts.json`.
 */
export interface StatementLayoutSource {
	/**
	 * Resolves the rows of the three statements for every template.
	 *
	 * @throws FailedCompanyRequest when the file did not load.
	 * @throws InvalidStatementLayouts when `layouts.json` does not match its schema.
	 */
	layouts(): Promise<StatementLayouts>;
}
