import type { AppAccessGateway } from "../appAccess/gateway";
import { authGatewayOnDemand } from "./authGatewayOnDemand";
import type { AuthGateway } from "./gateway";

// Only these functions name the modules that import Supabase, and each one loads them when the app
// needs them. So the first file of the app holds no code of Supabase.

/** The {@link AuthGateway} of Supabase. Its code loads on the first call. */
export function supabaseAuthOnDemand(): AuthGateway {
	return authGatewayOnDemand(async () =>
		(await import("./supabaseAuthGateway")).supabaseAuthGateway(),
	);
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
