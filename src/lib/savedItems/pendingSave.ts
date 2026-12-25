import { isCik } from "../domain/cik";
import { type RecentStorage, readRecent, storeRecent } from "../recentStorage";

/** The local storage key of the company to save after a sign-in. */
export const PENDING_SAVE_KEY = "arkadic-pending-save";

/** A company that a signed-out visitor asked to save. */
export interface PendingSave {
	/** The CIK with ten digits, such as `0000320193`. */
	cik: string;
	name: string;
}

/**
 * Keeps `company` for one hour, so the save survives a sign-in that leaves the
 * app. It replaces an earlier one, and `null` removes it.
 */
export function storePendingSave(
	storage: RecentStorage | null,
	company: PendingSave | null,
	now: number,
): void {
	storeRecent(storage, PENDING_SAVE_KEY, company, now);
}

/** Returns the company to save after the sign-in, or `null` if there is none. */
export function readPendingSave(
	storage: RecentStorage | null,
	now: number,
): PendingSave | null {
	return parsePendingSave(readRecent(storage, PENDING_SAVE_KEY, now));
}

/** Reads `value` as a company to save. Returns `null` for anything else. */
export function parsePendingSave(value: unknown): PendingSave | null {
	if (typeof value !== "object" || value === null) return null;
	const { cik, name } = value as Partial<PendingSave>;
	return isCik(cik) && typeof name === "string" ? { cik, name } : null;
}
