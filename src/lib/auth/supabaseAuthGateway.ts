import {
	type AuthError,
	isAuthRetryableFetchError,
	type Session,
} from "@supabase/supabase-js";

import { supabase } from "../supabase";
import { FailedAuthRequest } from "./errors";
import type { AuthGateway, AuthOutcome, AuthUser } from "./gateway";
import { toAuthFailure, toAuthUser, toProviderConnections } from "./mappers";

/**
 * The real {@link AuthGateway} adapter — the only place the Supabase auth client
 * and its types are named. Each port method delegates to `supabase.auth.*` and
 * maps the vendor result onto the app's own types. {@link supabaseAccessToken} is
 * the one call outside the port.
 */
export function supabaseAuthGateway(): AuthGateway {
	return {
		getCurrentUser: async () => {
			// Validate the token with the auth server (getUser) rather than
			// trusting the locally stored session (getSession), so a revoked or
			// tampered token in storage does not resolve as a signed-in user.
			const {
				data: { user },
				error,
			} = await supabase.auth.getUser();
			// No answer or a server error says nothing about the user, so the
			// stored session decides. With an expired token, Supabase cannot read
			// the session without the server, and the lookup fails.
			if (isAuthRetryableFetchError(error)) return storedUser();
			return toAuthUser(user);
		},
		onUserChange: (listener) => {
			const {
				data: { subscription },
			} = supabase.auth.onAuthStateChange((_event, session) => {
				listener(toAuthUser(session?.user ?? null));
			});
			return () => subscription.unsubscribe();
		},
		sendSignInCode: async (email) => {
			const { error } = await supabase.auth.signInWithOtp({
				email: email.value,
				options: { shouldCreateUser: true },
			});
			return toAuthOutcome(error);
		},
		verifySignInCode: async (email, code) => {
			const { error } = await supabase.auth.verifyOtp({
				email: email.value,
				token: code,
				type: "email",
			});
			return toAuthOutcome(error);
		},
		verifySignInLink: async (tokenHash) => {
			const { error } = await supabase.auth.verifyOtp({
				token_hash: tokenHash,
				type: "email",
			});
			return toAuthOutcome(error);
		},
		signInWithProvider: async (provider, returnTo) => {
			const { error } = await supabase.auth.signInWithOAuth({
				provider,
				options: { redirectTo: returnTo },
			});
			return toAuthOutcome(error);
		},
		signOut: async () => {
			// Without the scope, Supabase signs the user out on every device.
			const { error } = await supabase.auth.signOut({ scope: "local" });
			if (error === null) return { error: null };
			// Supabase removes the session of this device before it calls the server.
			// A failed call then leaves nobody signed in here, so it is no error.
			// If the session cannot be read, the error stays.
			const { data, error: sessionError } = await supabase.auth.getSession();
			const isSignedOutHere = data.session === null && sessionError === null;
			return toAuthOutcome(isSignedOutHere ? null : error);
		},
		signOutEverywhere: async () => {
			// If the server rejects the session of this device, Supabase reports a
			// success, although the other devices stay signed in. So check it first.
			const { error: userError } = await supabase.auth.getUser();
			if (userError) return toAuthOutcome(userError);
			const { error } = await supabase.auth.signOut({ scope: "global" });
			return toAuthOutcome(error);
		},
		sendEmailChangeCode: async (newEmail) => {
			const { error } = await supabase.auth.updateUser({
				email: newEmail.value,
			});
			return toAuthOutcome(error);
		},
		confirmEmailChange: async (newEmail, code) => {
			const { data, error } = await supabase.auth.verifyOtp({
				email: newEmail.value,
				token: code,
				type: "email_change",
			});
			if (error) return toAuthOutcome(error);
			// If the project also asks the old address to confirm, Supabase accepts
			// the code but returns no user. The account then keeps its old email.
			if (data.user === null) {
				return {
					error: new FailedAuthRequest("Your old address must confirm too."),
				};
			}
			return { error: null };
		},
		getProviderConnections: async () => {
			const { data, error } = await supabase.auth.getUser();
			if (error) throw toAuthFailure(error);
			return toProviderConnections(data.user);
		},
		connectProvider: async (provider, returnTo) => {
			const { error } = await supabase.auth.linkIdentity({
				provider,
				options: { redirectTo: returnTo },
			});
			return toAuthOutcome(error);
		},
		disconnectProvider: async (id) => {
			// Supabase checks only that one identity stays, so check the email here.
			const { data, error: userError } = await supabase.auth.getUser();
			if (userError) return toAuthOutcome(userError);
			const identity = data.user.identities?.find(
				(candidate) => candidate.identity_id === id,
			);
			const isRemovable = toProviderConnections(data.user).some(
				(connection) => connection.id === id && connection.removable,
			);
			if (identity === undefined || !isRemovable) {
				return {
					error: new FailedAuthRequest("This account cannot be disconnected."),
				};
			}
			const { error } = await supabase.auth.unlinkIdentity(identity);
			return toAuthOutcome(error);
		},
	};
}

/**
 * Resolves the access token of the signed-in user, or `null` when nobody is
 * signed in. If the token is expired, Supabase first gets a new one.
 *
 * @throws AuthFailure when Supabase cannot get a new token.
 */
export async function supabaseAccessToken(): Promise<string | null> {
	const session = await storedSession();
	return session?.access_token ?? null;
}

async function storedUser(): Promise<AuthUser | null> {
	const session = await storedSession();
	return toAuthUser(session?.user ?? null);
}

async function storedSession(): Promise<Session | null> {
	const { data, error } = await supabase.auth.getSession();
	if (error) throw toAuthFailure(error);
	return data.session;
}

function toAuthOutcome(error: AuthError | null): AuthOutcome {
	return { error: error ? toAuthFailure(error) : null };
}
