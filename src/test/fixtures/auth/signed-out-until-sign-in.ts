import type { AuthGateway, AuthUser } from "../../../lib/auth/gateway";
import { alwaysAuthenticatedAuth } from "./always-authenticated";
import { fakeUser } from "./user";

/**
 * An {@link AuthGateway} fake where nobody is signed in until the code or the
 * link of the mail is accepted, which reports the user to the listener. Use it
 * to arrange a sign-in.
 */
export function signedOutUntilSignInAuth(): AuthGateway {
	let report: (user: AuthUser | null) => void = () => {};
	const signIn = async () => {
		report(fakeUser);
		return { error: null };
	};
	return {
		...alwaysAuthenticatedAuth(),
		getCurrentUser: async () => null,
		onUserChange: (listener) => {
			report = listener;
			return () => {};
		},
		verifySignInCode: signIn,
		verifySignInLink: signIn,
	};
}
