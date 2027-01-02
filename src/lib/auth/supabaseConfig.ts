/** The address and the public key of the Supabase project. */
export interface SupabaseConfig {
	url: string;
	anonKey: string;
}

/**
 * Reads the Supabase project of this build.
 *
 * @throws Error when one of the two environment variables is missing.
 */
export function supabaseConfig(): SupabaseConfig {
	const url = import.meta.env.VITE_SUPABASE_URL;
	const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
	if (!url || !anonKey) {
		throw new Error(
			"Missing Supabase environment variables. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env.local file.",
		);
	}
	return { url, anonKey };
}
