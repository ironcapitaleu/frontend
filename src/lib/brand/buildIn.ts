/** The session storage key that records that the home page played its build-in. */
export const BUILD_IN_PLAYED_KEY = "arkadic-build-in-played";

/** The part of `Storage` the build-in flag needs. */
export type BuildInStorage = Pick<Storage, "getItem" | "setItem">;

/**
 * Reports whether the build-in of the mark still has to play in this visit.
 * A visit is one browser session. When storage throws, the mark stands still,
 * so a blocked storage never replays the build-in on each load.
 *
 * @param storage - The session storage, or `null` where there is none.
 * @returns `true` when no build-in has played in this visit.
 */
export function isBuildInDue(storage: BuildInStorage | null): boolean {
	try {
		return storage !== null && storage.getItem(BUILD_IN_PLAYED_KEY) === null;
	} catch {
		return false;
	}
}

/**
 * Records that the build-in played in this visit. A storage that throws
 * records nothing.
 *
 * @param storage - The session storage, or `null` where there is none.
 */
export function markBuildInPlayed(storage: BuildInStorage | null): void {
	try {
		storage?.setItem(BUILD_IN_PLAYED_KEY, "1");
	} catch {
		/* A blocked storage keeps no record, and the next check reads it as not due. */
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
