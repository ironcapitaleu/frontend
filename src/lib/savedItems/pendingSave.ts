import { localStorageOrNull, readRecent, storeRecent } from "../recentStorage";

/** The local storage key of the company to save after a sign-in. */
export const PENDING_SAVE_KEY = "arkadic-pending-save";

/** A company that a signed-out visitor asked to save. */
export interface PendingSave {
	cik: string;
	name: string;
}

/**
 * Keeps `company` for one hour, so the save survives a sign-in that leaves the
 * app. It replaces an earlier one, and `null` removes it.
 */
export function storePendingSave(company: PendingSave | null): void {
	storeRecent(localStorageOrNull(), PENDING_SAVE_KEY, company, Date.now());
}

/** Returns the company to save after the sign-in, or `null` if there is none. */
export function readPendingSave(): PendingSave | null {
	const stored = readRecent(localStorageOrNull(), PENDING_SAVE_KEY, Date.now());
	if (typeof stored !== "object" || stored === null) return null;
	const { cik, name } = stored as Partial<PendingSave>;
	return typeof cik === "string" && typeof name === "string"
		? { cik, name }
		: null;
}
