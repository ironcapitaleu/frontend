import { FailedAuthRequest } from "./errors";
import type { AuthGateway, AuthOutcome } from "./gateway";

/**
 * Makes an {@link AuthGateway} that loads the real one on its first call. So the code of the vendor
 * is not in the first file of the app. If that code does not load, an action reports a
 * {@link FailedAuthRequest}, a lookup rejects with it, and the next call loads the code again.
 *
 * @param load - Loads the real gateway. It runs once after a success.
 */
export function authGatewayOnDemand(
	load: () => Promise<AuthGateway>,
): AuthGateway {
	let loading: Promise<AuthGateway> | null = null;

	function loaded(): Promise<AuthGateway> {
		loading ??= load().catch(() => {
			loading = null;
			throw new FailedAuthRequest("The sign-in did not load. Try again.");
		});
		return loading;
	}

	async function act(
		action: (gateway: AuthGateway) => Promise<AuthOutcome>,
	): Promise<AuthOutcome> {
		let gateway: AuthGateway;
		try {
			gateway = await loaded();
		} catch (error) {
			return { error: error as FailedAuthRequest };
		}
		return action(gateway);
	}

	return {
		getCurrentUser: async () => (await loaded()).getCurrentUser(),
		onUserChange: (listener) => {
			let isOver = false;
			let unsubscribe = () => {};
			loaded().then(
				(gateway) => {
					if (!isOver) unsubscribe = gateway.onUserChange(listener);
				},
				// `getCurrentUser` and each action report this failure.
				() => {},
			);
			return () => {
				isOver = true;
				unsubscribe();
			};
		},
		sendSignInCode: (email) => act((real) => real.sendSignInCode(email)),
		verifySignInCode: (email, code) =>
			act((real) => real.verifySignInCode(email, code)),
		verifySignInLink: (tokenHash) =>
			act((real) => real.verifySignInLink(tokenHash)),
		signInWithProvider: (provider, returnTo) =>
			act((real) => real.signInWithProvider(provider, returnTo)),
		signOut: () => act((real) => real.signOut()),
		signOutEverywhere: () => act((real) => real.signOutEverywhere()),
		sendEmailChangeCode: (newEmail) =>
			act((real) => real.sendEmailChangeCode(newEmail)),
		confirmEmailChange: (newEmail, code) =>
			act((real) => real.confirmEmailChange(newEmail, code)),
		getProviderConnections: async () =>
			(await loaded()).getProviderConnections(),
		connectProvider: (provider, returnTo) =>
			act((real) => real.connectProvider(provider, returnTo)),
		disconnectProvider: (id) => act((real) => real.disconnectProvider(id)),
	};
}
