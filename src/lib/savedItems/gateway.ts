import type { ItemName } from "../domain/itemName";
import type { FailedSavedItemsRequest, UnknownSavedScreen } from "./errors";
import type { ScreenSettings } from "./screenSettings";

/** A company that the account saved. */
export interface SavedCompany {
	/** The CIK with ten digits, such as `0000320193`. It names the company. */
	cik: string;
	savedAt: Date;
}

/** What the app sends to save a screen. */
export interface NewScreen {
	/**
	 * A UUID that the app creates for each new screen. A second try has the same ID,
	 * so it creates no second screen.
	 */
	id: string;
	name: ItemName;
	settings: ScreenSettings;
}

/** A screen that the account saved. */
export interface SavedScreen {
	id: string;
	name: string;
	/** The settings, or `null` if the app cannot read them. */
	settings: ScreenSettings | null;
	savedAt: Date;
}

/**
 * The app's port for the saved items of the signed-in account, in the app's own
 * vocabulary.
 *
 * Every method rejects with a {@link FailedSavedItemsRequest} when its request
 * does not complete. A change can take effect although its answer is lost, so
 * each change is safe to repeat.
 */
export interface SavedItemsGateway {
	/** Resolves the saved companies, the newest save first. */
	listCompanies(): Promise<readonly SavedCompany[]>;
	/** Saves the company `cik`. A company that is saved already keeps its date. */
	saveCompany(cik: string): Promise<void>;
	/** Removes the company `cik`. Resolves also when it is not saved. */
	removeCompany(cik: string): Promise<void>;
	/** Resolves the saved screens, the newest save first. */
	listScreens(): Promise<readonly SavedScreen[]>;
	/**
	 * Saves `screen`. Two screens can have the same name. If a screen with this ID is
	 * saved already, it gets the new name and settings and keeps its date.
	 */
	saveScreen(screen: NewScreen): Promise<void>;
	/**
	 * Changes the name of the screen `id`. Rejects with {@link UnknownSavedScreen}
	 * when it is not saved.
	 */
	renameScreen(id: string, name: ItemName): Promise<void>;
	/** Removes the screen `id`. Resolves also when it is not saved. */
	removeScreen(id: string): Promise<void>;
}
