import { type RecentStorage, readRecent, storeRecent } from "../recentStorage";

/** The local storage key of the page to return to after a sign-in. */
export const RETURN_PATH_KEY = "arkadic-return-path";

/** The pages of the sign-in itself. A return to them leads nowhere. */
const SIGN_IN_PAGES = ["/login", "/auth/"];

/** The router state that a link to the sign-in page carries. */
export interface SignInState {
	returnPath: string;
	/** The name of the company that the site saves after the sign-in. */
	saving?: string;
}

/**
 * Reads `value` as a path of this site, with its query and hash. Returns `null`
 * for anything else, such as another site or a page of the sign-in.
 */
export function parseReturnPath(value: unknown): string | null {
	if (typeof value !== "string" || !value.startsWith("/")) return null;
	// The base is a placeholder. A browser reads `//host` and `/\host` as another
	// site, and the origin then differs from the base.
	const base = "https://site.invalid";
	const url = URL.canParse(value, base) ? new URL(value, base) : null;
	if (url === null || url.origin !== base) return null;
	// The router ignores the case of a path.
	const page = url.pathname.toLowerCase();
	if (SIGN_IN_PAGES.some((prefix) => page.startsWith(prefix))) return null;
	// The URL drops the dot of `/.//host`, and `//host` names another site.
	if (page.startsWith("//")) return null;
	return url.pathname + url.search + url.hash;
}

/**
 * Returns the router state for a link from `location` to the sign-in page. On the
 * sign-in page itself, it keeps the path that `location` already carries.
 */
export function signInState(location: {
	pathname: string;
	search: string;
	hash: string;
	state?: unknown;
}): SignInState | null {
	const returnPath =
		parseReturnPath(location.pathname + location.search + location.hash) ??
		returnPathOfState(location.state);
	return returnPath === null ? null : { returnPath };
}

/** Returns the return path in the router state `state`, or `null`. */
export function returnPathOfState(state: unknown): string | null {
	if (typeof state !== "object" || state === null) return null;
	return parseReturnPath((state as Partial<SignInState>).returnPath);
}

/** Returns the name of the company to save in the router state `state`, or `null`. */
export function savingOfState(state: unknown): string | null {
	if (typeof state !== "object" || state === null) return null;
	const { saving } = state as Partial<SignInState>;
	return typeof saving === "string" ? saving : null;
}

/**
 * Stores `path` for a sign-in that leaves the page, through a provider or the
 * link of the mail. `null` removes the stored path.
 */
export function storeReturnPath(
	storage: RecentStorage | null,
	path: string | null,
	now: number,
): void {
	storeRecent(storage, RETURN_PATH_KEY, path, now);
}

/** Returns the stored path, or `null` if there is none or it is at least an hour old. */
export function readReturnPath(
	storage: RecentStorage | null,
	now: number,
): string | null {
	return parseReturnPath(readRecent(storage, RETURN_PATH_KEY, now));
}
