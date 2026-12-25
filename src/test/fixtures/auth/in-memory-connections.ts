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
