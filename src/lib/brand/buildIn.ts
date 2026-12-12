/** The session storage key that records that the home page played its build-in. */
export const BUILD_IN_PLAYED_KEY = "arkadic-build-in-played";

/** The part of `Storage` the build-in flag needs. */
export type BuildInStorage = Pick<Storage, "getItem" | "setItem">;

/**
 * Reports whether the build-in of the mark plays on this load, and records
 * that it played. It plays on the first load of a visit. A visit is one tab,
 * from the first load until the tab closes. When storage cannot hold the
 * record, the mark stands still, so a full or blocked storage never replays
 * the build-in on each load.
 *
 * @param storage - The session storage, or `null` where there is none.
 * @returns `true` on the first load of a visit whose storage records it.
 */
export function claimBuildIn(storage: BuildInStorage | null): boolean {
	try {
		if (storage === null || storage.getItem(BUILD_IN_PLAYED_KEY) !== null) {
			return false;
		}
		storage.setItem(BUILD_IN_PLAYED_KEY, "1");
		return true;
	} catch {
		return false;
	}
}

/**
 * Returns the session storage of the window, or `null` where reading it
 * throws, as it does when the browser blocks storage.
 */
export function sessionStorageOrNull(): BuildInStorage | null {
	try {
		return window.sessionStorage;
	} catch {
		return null;
	}
}
