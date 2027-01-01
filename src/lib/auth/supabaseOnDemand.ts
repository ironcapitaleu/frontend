import type { AppAccessGateway } from "../appAccess/gateway";
import { authGatewayOnDemand } from "./authGatewayOnDemand";
import type { AuthGateway } from "./gateway";
import {
	canHoldSupabaseUser,
	onSupabaseSessionElsewhere,
	supabaseSessionKey,
} from "./supabaseSession";

// Only these functions name the modules that import Supabase, and each one loads them when the app
// needs them. So the first file of the app holds no code of Supabase.

/** The {@link AuthGateway} of Supabase. Its code loads when a user is signed in or signs in. */
export function supabaseAuthOnDemand(): AuthGateway {
	const key = () => supabaseSessionKey(import.meta.env.VITE_SUPABASE_URL);
	return authGatewayOnDemand({
		load: async () =>
			(await import("./supabaseAuthGateway")).supabaseAuthGateway(),
		canHoldUser: () => canHoldSupabaseUser(key()),
		onSignInElsewhere: (listener) =>
			onSupabaseSessionElsewhere(key(), listener),
	});
}

/** The access token of the signed-in user, or `null` when nobody is signed in. */
export async function supabaseTokenOnDemand(): Promise<string | null> {
	return (await import("./supabaseAuthGateway")).supabaseAccessToken();
}

/** The {@link AppAccessGateway} of Supabase Auth. Its code loads on the first call. */
export function supabaseAppAccessOnDemand(): AppAccessGateway {
	const real = async () =>
		(
			await import("../appAccess/supabaseAppAccessGateway")
		).supabaseAppAccessGateway();
	return {
		readRequest: async (id) => (await real()).readRequest(id),
		allow: async (id) => (await real()).allow(id),
		refuse: async (id) => (await real()).refuse(id),
	};
}
