import { supabase } from "../supabase";

/**
 * Resolves the access token of the signed-in user, or `null` when nobody is
 * signed in. If the token is expired, Supabase first gets a new one.
 */
export async function supabaseAccessToken(): Promise<string | null> {
	const { data } = await supabase.auth.getSession();
	return data.session?.access_token ?? null;
}
