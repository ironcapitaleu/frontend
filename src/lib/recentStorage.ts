/** How long a stored value is valid: one hour, in milliseconds. */
const LIFETIME_MS = 60 * 60 * 1000;

/** The part of `Storage` that a recent value needs. */
export type RecentStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Stores `value` as JSON under `key` for one hour. `null` removes the stored value. */
export function storeRecent(
	storage: RecentStorage | null,
	key: string,
	value: unknown,
	now: number,
): void {
	try {
		// A failed write must not leave the earlier value.
		storage?.removeItem(key);
		if (value !== null) {
			storage?.setItem(key, JSON.stringify({ value, at: now }));
		}
	} catch {
		// A full or blocked storage loses the value. Each caller works without it.
	}
}

/**
 * Returns the value under `key`, or `null` if there is none or it is at least
 * an hour old. The value can have any shape, because a user can edit the storage.
 */
export function readRecent(
	storage: RecentStorage | null,
	key: string,
	now: number,
): unknown {
	try {
		const stored = JSON.parse(storage?.getItem(key) ?? "null");
		return now - stored?.at < LIFETIME_MS ? (stored.value ?? null) : null;
	} catch {
		return null;
	}
}

/**
 * Returns the local storage of the window, or `null` where reading it throws,
 * as it does when the browser blocks storage.
 */
export function localStorageOrNull(): RecentStorage | null {
	try {
		return window.localStorage;
	} catch {
		return null;
	}
}
