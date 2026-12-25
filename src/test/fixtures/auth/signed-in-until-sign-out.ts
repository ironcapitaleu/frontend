import type { AuthGateway, AuthUser } from "../../../lib/auth/gateway";
import { alwaysAuthenticatedAuth } from "./always-authenticated";

/**
 * An {@link AuthGateway} fake where the user is signed in until a sign-out, on this
 * device or on all, which reports the change to the listener. Use it to arrange a sign-out.
 */
export function signedInUntilSignOutAuth(): AuthGateway {
	let report: (user: AuthUser | null) => void = () => {};
	const signOut = async () => {
		report(null);
		return { error: null };
	};
	return {
		...alwaysAuthenticatedAuth(),
		onUserChange: (listener) => {
			report = listener;
			return () => {};
		},
		signOut,
		signOutEverywhere: signOut,
	};
}
