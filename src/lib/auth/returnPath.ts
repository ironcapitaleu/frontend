/** The local storage key of the page to return to after a sign-in. */
export const RETURN_PATH_KEY = "arkadic-return-path";

/** How long a stored return path is valid: one hour, in milliseconds. */
const LIFETIME_MS = 60 * 60 * 1000;

/** The pages of the sign-in itself. A return to them leads nowhere. */
const SIGN_IN_PAGES = ["/login", "/auth/"];

/** The part of `Storage` that the return path needs. */
export type ReturnPathStorage = Pick<
	Storage,
	"getItem" | "setItem" | "removeItem"
>;

/** The router state that a link to the sign-in page carries. */
export interface SignInState {
	returnPath: string;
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

/**
 * Stores `path` for a sign-in that leaves the page, through a provider or the
 * link of the mail. `null` removes the stored path.
 */
export function storeReturnPath(
	storage: ReturnPathStorage | null,
	path: string | null,
	now: number,
): void {
	try {
		if (path === null) storage?.removeItem(RETURN_PATH_KEY);
		else storage?.setItem(RETURN_PATH_KEY, JSON.stringify({ path, at: now }));
	} catch {
		// A full or blocked storage only loses the way back, not the sign-in.
	}
}

/** Returns the stored path, or `null` if there is none or it is too old. */
export function readReturnPath(
	storage: ReturnPathStorage | null,
	now: number,
): string | null {
	try {
		const stored = JSON.parse(storage?.getItem(RETURN_PATH_KEY) ?? "null");
		if (stored === null || !(now - stored.at < LIFETIME_MS)) return null;
		return parseReturnPath(stored.path);
	} catch {
		return null;
	}
}

/**
 * Returns the local storage of the window, or `null` where reading it throws,
 * as it does when the browser blocks storage.
 */
export function localStorageOrNull(): ReturnPathStorage | null {
	try {
		return window.localStorage;
	} catch {
		return null;
	}
}
