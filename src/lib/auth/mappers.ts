import {
	type AuthError,
	isAuthRetryableFetchError,
	type User,
} from "@supabase/supabase-js";

import {
	type AuthFailure,
	FailedAuthRequest,
	InvalidSignInCode,
} from "./errors";
import type { AuthUser, OAuthProvider, ProviderConnection } from "./gateway";

/**
 * Maps the vendor `User` down to the app's {@link AuthUser}.
 *
 * Vendor-free pure logic: the Supabase auth client is never touched here, so the
 * mapping is unit-tested directly while the `supabase.auth.*` delegation in
 * {@link supabaseAuthGateway} stays integration territory.
 */
export function toAuthUser(user: User | null): AuthUser | null {
	if (!user) {
		return null;
	}
	return { id: user.id, email: user.email ?? null };
}

/** The keys are all OAuth providers. A record makes the compiler report a missing one. */
const OAUTH_PROVIDERS: Record<OAuthProvider, true> = {
	google: true,
	github: true,
};

/**
 * Maps the identities of the vendor `User` to the app's {@link ProviderConnection}s.
 * An identity of another kind, such as the email, is not in the result.
 *
 * Supabase refuses to remove the last identity. If no identity that stays holds the
 * email of the user, it replaces this email with the email of another identity. The
 * sign-in codes then go to that address, so such a connection is not removable.
 */
export function toProviderConnections(user: User): ProviderConnection[] {
	const identities = (user.identities ?? []).map((identity) => ({
		id: identity.identity_id,
		provider: identity.provider,
		email: toEmail(identity.identity_data?.email),
	}));
	const userEmail = toEmail(user.email);

	return identities
		.filter((identity) => isOAuthIdentity(identity))
		.map((connection) => ({
			...connection,
			removable: identities.some(
				(other) =>
					other.id !== connection.id &&
					other.email !== null &&
					other.email === userEmail,
			),
		}));
}

function isOAuthIdentity<T extends { provider: string }>(
	identity: T,
): identity is T & { provider: OAuthProvider } {
	return Object.hasOwn(OAUTH_PROVIDERS, identity.provider);
}

/** Supabase compares emails in lower case, but keeps the spelling of the provider. */
function toEmail(value: unknown): string | null {
	return typeof value === "string" && value !== "" ? value.toLowerCase() : null;
}

/**
 * Maps a Supabase `AuthError` onto an app-owned {@link AuthFailure}: the
 * `otp_expired` code becomes {@link InvalidSignInCode}, anything else
 * {@link FailedAuthRequest}. The vendor message is carried through as the reason.
 *
 * Supabase answers `otp_expired` for a wrong code and for a used or expired
 * code or link alike.
 *
 * A failed fetch, or an answer with a status from `500` to `504` or from `520`
 * to `530`, becomes a {@link FailedAuthRequest} with no reason. Supabase marks
 * these errors as retryable, and their vendor message, such as "Failed to
 * fetch", tells the visitor nothing.
 */
export function toAuthFailure(error: AuthError): AuthFailure {
	if (isAuthRetryableFetchError(error)) {
		return new FailedAuthRequest();
	}
	if (error.code === "otp_expired") {
		return new InvalidSignInCode(error.message);
	}
	return new FailedAuthRequest(error.message);
}
