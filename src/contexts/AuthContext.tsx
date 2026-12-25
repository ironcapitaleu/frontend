import { createContext, useContext, type ReactNode } from "react";

import { type AuthState, useAuth } from "../hooks/useAuth";
import type { AuthGateway } from "../lib/auth/gateway";
import { supabaseAuthGateway } from "../lib/auth/supabaseAuthGateway";

/** The auth state, and whether this build of the site has accounts. */
interface AuthContextValue extends AuthState {
	/** `false` hides the sign-in and the account pages. */
	hasAccounts: boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * The production auth gateway, created once so the `useAuth` subscription stays
 * stable across renders. Tests inject their own fake via the `gateway` prop.
 */
const defaultGateway = supabaseAuthGateway();

/** `VITE_ACCOUNTS=off` turns the accounts off. `wrangler.toml` sets it per environment. */
const defaultHasAccounts = import.meta.env.VITE_ACCOUNTS !== "off";

/**
 * Provides auth state to the tree via an injected {@link AuthGateway}.
 *
 * Why the `gateway` prop? Production uses the real Supabase adapter (the
 * default); tests pass a fake so no test touches the network.
 *
 * Without accounts, everyone is signed out, also a visitor whose browser still
 * holds a session.
 */
export function AuthProvider({
	children,
	gateway = defaultGateway,
	hasAccounts = defaultHasAccounts,
}: {
	children: ReactNode;
	gateway?: AuthGateway;
	hasAccounts?: boolean;
}) {
	const auth = useAuth(gateway);
	const value = hasAccounts
		? { ...auth, hasAccounts }
		: { ...auth, hasAccounts, user: null, loading: false };

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Returns the auth context of the nearest {@link AuthProvider}.
 *
 * @throws Error when used outside an `AuthProvider` — every consumer must sit
 * under the provider.
 */
export function useAuthContext() {
	const context = useContext(AuthContext);
	if (context === undefined) {
		throw new Error("useAuthContext must be used within an AuthProvider");
	}
	return context;
}
