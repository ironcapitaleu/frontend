import { useCallback } from "react";

import type {
	AuthGateway,
	AuthOutcome,
	ProviderConnection,
} from "../lib/auth/gateway";
import { useLoad } from "./useLoad";

/** The part of the auth port that manages the provider accounts of a user. */
export type ProviderConnectionGateway = Pick<
	AuthGateway,
	"getProviderConnections" | "connectProvider" | "disconnectProvider"
>;

/** What is known about the provider accounts of the current user. */
export type ProviderConnectionsState =
	| { status: "loading" }
	| { status: "failed" }
	| { status: "ready"; connections: ProviderConnection[] };

const LOADING: ProviderConnectionsState = { status: "loading" };

/**
 * Loads the provider accounts of the current user from `gateway`.
 *
 * The state has one of three statuses:
 * - `loading` until the gateway answers.
 * - `ready` with the accounts in `connections`.
 * - `failed` if the load failed. `retry` starts a new load.
 *
 * `disconnect` resolves the outcome after the list is loaded again, also after a
 * failure, because a failed request can still have disconnected the account. The state
 * keeps the old list until then.
 *
 * Pass the same `gateway` object on every render, because a new one starts a new load.
 */
export function useProviderConnections(gateway: ProviderConnectionGateway) {
	const load = useCallback(async (): Promise<ProviderConnectionsState> => {
		try {
			return {
				status: "ready",
				connections: await gateway.getProviderConnections(),
			};
		} catch {
			return { status: "failed" };
		}
	}, [gateway]);
	const { state, retry, update } = useLoad(load);

	const disconnect = async (id: string): Promise<AuthOutcome> => {
		try {
			return await gateway.disconnectProvider(id);
		} finally {
			const next = await load();
			update(() => next);
		}
	};

	return { state: state ?? LOADING, retry, disconnect };
}
