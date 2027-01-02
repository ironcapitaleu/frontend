import { FailedAuthRequest } from "./errors";
import type { AuthGateway, AuthOutcome } from "./gateway";

/** The parts that {@link authGatewayOnDemand} needs. */
export interface AuthGatewayParts {
	/** Loads the real gateway. It runs again only after a failure. */
	load: () => Promise<AuthGateway>;
	/** Whether this browser can hold a signed-in user. `false` answers a lookup without a load. */
	canHoldUser: () => boolean;
	/** Calls `listener` when another tab signs a user in. Returns the function that ends it. */
	onSignInElsewhere: (listener: () => void) => () => void;
}

/**
 * Makes an {@link AuthGateway} that loads the real one when the app needs it. A visitor who is not
 * signed in and does not sign in never loads the code of the vendor.
 *
 * If that code does not load, an action reports a {@link FailedAuthRequest}, a lookup rejects with
 * it, and the next call loads the code again.
 */
export function authGatewayOnDemand({
	load,
	canHoldUser,
	onSignInElsewhere,
}: AuthGatewayParts): AuthGateway {
	const waiting = new Set<(gateway: AuthGateway) => void>();
	let loading: Promise<AuthGateway> | null = null;
	let real: AuthGateway | null = null;

	function loaded(): Promise<AuthGateway> {
		loading ??= load().then(
			(gateway) => {
				real = gateway;
				for (const subscribe of waiting) subscribe(gateway);
				waiting.clear();
				return gateway;
			},
			(cause) => {
				loading = null;
				// After a release, only a new document knows the name of the file.
				throw new FailedAuthRequest(
					"The sign-in did not load. Reload the page.",
					{ cause },
				);
			},
		);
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
		getCurrentUser: async () =>
			real === null && !canHoldUser()
				? null
				: (await loaded()).getCurrentUser(),
		onUserChange: (listener) => {
			if (real !== null) return real.onUserChange(listener);

			let unsubscribe = () => {};
			const subscribe = (gateway: AuthGateway) => {
				unsubscribe = gateway.onUserChange(listener);
			};
			waiting.add(subscribe);
			const stopWatch = onSignInElsewhere(() => {
				// The visitor did not ask for this load, so a failure leaves the tab signed out.
				loaded().catch(() => {});
			});
			return () => {
				waiting.delete(subscribe);
				stopWatch();
				unsubscribe();
			};
		},
		sendSignInCode: (email) => act((to) => to.sendSignInCode(email)),
		verifySignInCode: (email, code) =>
			act((to) => to.verifySignInCode(email, code)),
		verifySignInLink: (tokenHash) =>
			act((to) => to.verifySignInLink(tokenHash)),
		signInWithProvider: (provider, returnTo) =>
			act((to) => to.signInWithProvider(provider, returnTo)),
		signOut: () => act((to) => to.signOut()),
		signOutEverywhere: () => act((to) => to.signOutEverywhere()),
		sendEmailChangeCode: (newEmail) =>
			act((to) => to.sendEmailChangeCode(newEmail)),
		confirmEmailChange: (newEmail, code) =>
			act((to) => to.confirmEmailChange(newEmail, code)),
		getProviderConnections: async () =>
			(await loaded()).getProviderConnections(),
		connectProvider: (provider, returnTo) =>
			act((to) => to.connectProvider(provider, returnTo)),
		disconnectProvider: (id) => act((to) => to.disconnectProvider(id)),
	};
}
