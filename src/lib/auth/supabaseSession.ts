/**
 * Returns the key under which the browser stores the Supabase session of the project at `url`. It
 * equals the default of Supabase, so a visitor who is signed in stays signed in.
 */
export function supabaseSessionKey(url: string): string {
	return `sb-${new URL(url).hostname.split(".")[0]}-auth-token`;
}

/**
 * Whether the page can have a signed-in user: the browser stores a session under `key`, or the
 * address carries the answer of an OAuth provider, which Supabase turns into a session.
 */
export function canHoldSupabaseUser(key: string): boolean {
	return hasSession(key) || isProviderAnswer(window.location);
}

/**
 * Calls `listener` when another tab stores a session under `key`. Returns the function that ends it.
 */
export function onSupabaseSessionElsewhere(
	key: string,
	listener: () => void,
): () => void {
	// The browser sends this event only to the other tabs of the site.
	const onStorage = (event: StorageEvent) => {
		if (event.key === key && event.newValue !== null) listener();
	};
	window.addEventListener("storage", onStorage);
	return () => window.removeEventListener("storage", onStorage);
}

function hasSession(key: string): boolean {
	try {
		return window.localStorage.getItem(key) !== null;
	} catch {
		// The browser blocks the storage. Supabase then keeps a session only until the next load.
		return false;
	}
}

function isProviderAnswer({ hash, search }: Location): boolean {
	return (
		new URLSearchParams(hash.slice(1)).has("access_token") ||
		new URLSearchParams(search).has("code")
	);
}
