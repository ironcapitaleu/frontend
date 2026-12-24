import type { FailedSavedItemsRequest } from "./errors";

/** A company that the account saved. */
export interface SavedCompany {
	/** The CIK with ten digits, such as `0000320193`. It names the company. */
	cik: string;
	savedAt: Date;
}

/**
 * The app's port for the saved items of the signed-in account, in the app's own
 * vocabulary.
 *
 * Every method rejects with a {@link FailedSavedItemsRequest}. A change can take
 * effect although its answer is lost, so each change is safe to repeat.
 */
export interface SavedItemsGateway {
	/** Resolves the saved companies, the newest save first. */
	listCompanies(): Promise<readonly SavedCompany[]>;
	/** Saves the company `cik`. A company that is saved already keeps its date. */
	saveCompany(cik: string): Promise<void>;
	/** Removes the company `cik`. Resolves also when it is not saved. */
	removeCompany(cik: string): Promise<void>;
}
