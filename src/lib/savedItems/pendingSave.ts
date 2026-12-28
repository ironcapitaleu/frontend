import { isCik } from "../domain/cik";
import { type RecentStorage, readRecent, storeRecent } from "../recentStorage";
import { parseScreenSettings, type ScreenSettings } from "./screenSettings";

/** The local storage key of the item to save after a sign-in. */
export const PENDING_SAVE_KEY = "arkadic-pending-save";

/** The company or the screen that a signed-out visitor asked to save. */
export type PendingSave = PendingCompany | PendingScreen;

/** A company to save after the sign-in. */
export interface PendingCompany {
	/** The CIK with ten digits, such as `0000320193`. */
	cik: string;
	name: string;
}

/** A screen to save after the sign-in. It gets its name then. */
export interface PendingScreen {
	screen: ScreenSettings;
}

/**
 * Keeps `item` for one hour, so the save survives a sign-in that leaves the
 * app. It replaces an earlier one, and `null` removes it.
 */
export function storePendingSave(
	storage: RecentStorage | null,
	item: PendingSave | null,
	now: number,
): void {
	storeRecent(storage, PENDING_SAVE_KEY, item, now);
}

/** Returns the item to save after the sign-in, or `null` if there is none. */
export function readPendingSave(
	storage: RecentStorage | null,
	now: number,
): PendingSave | null {
	return parsePendingSave(readRecent(storage, PENDING_SAVE_KEY, now));
}

/** Reads `value` as an item to save. Returns `null` for anything else. */
export function parsePendingSave(value: unknown): PendingSave | null {
	if (typeof value !== "object" || value === null) return null;
	if ("screen" in value) {
		const screen = parseScreenSettings(value.screen);
		return screen && { screen };
	}
	const { cik, name } = value as Partial<PendingCompany>;
	return isCik(cik) && typeof name === "string" ? { cik, name } : null;
}
