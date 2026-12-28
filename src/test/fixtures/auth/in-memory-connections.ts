import type { ProviderConnectionGateway } from "../../../hooks/useProviderConnections";
import { FailedAuthRequest } from "../../../lib/auth/errors";
import type { ProviderConnection } from "../../../lib/auth/gateway";
import { fakeUser } from "./user";

/** A Google account with the email of the fake user. The user can disconnect it. */
export const fakeGoogleConnection: ProviderConnection = {
	id: "google-1",
	provider: "google",
	email: fakeUser.email,
	removable: true,
};

/**
 * A {@link ProviderConnectionGateway} fake that holds `connections` in memory, so a
 * disconnected account leaves the list. `connectProvider` succeeds, but changes
 * nothing, because the real one leaves the page.
 */
export function inMemoryConnections(
	connections: readonly ProviderConnection[] = [fakeGoogleConnection],
): ProviderConnectionGateway {
	let held = connections;
	return {
		getProviderConnections: async () => [...held],
		connectProvider: async () => ({ error: null }),
		disconnectProvider: async (id) => {
			const isRemovable = held.some(
				(connection) => connection.id === id && connection.removable,
			);
			if (!isRemovable) {
				return {
					error: new FailedAuthRequest("This account cannot be disconnected."),
				};
			}
			held = held.filter((connection) => connection.id !== id);
			return { error: null };
		},
	};
}

/** A {@link ProviderConnectionGateway} fake whose first load fails. */
export function failingFirstLoadOfConnections(): ProviderConnectionGateway {
	const working = inMemoryConnections();
	let loads = 0;
	return {
		...working,
		getProviderConnections: async () => {
			loads += 1;
			if (loads === 1) throw new FailedAuthRequest();
			return working.getProviderConnections();
		},
	};
}

/**
 * A {@link ProviderConnectionGateway} fake that disconnects the account and then
 * reports a failure.
 */
export function failingAfterDisconnect(): ProviderConnectionGateway {
	const working = inMemoryConnections();
	return {
		...working,
		disconnectProvider: async (id) => {
			await working.disconnectProvider(id);
			return { error: new FailedAuthRequest() };
		},
	};
}
