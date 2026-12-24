import { useCallback, useEffect, useRef, useState } from "react";

import {
	type ApiKeyFailure,
	toApiKeyFailure,
	UnknownApiKey,
} from "../lib/apiKeys/errors";
import type {
	ApiKeyGateway,
	ApiKeyList,
	CreatedApiKey,
} from "../lib/apiKeys/gateway";
import type { KeyName } from "../lib/apiKeys/keyName";

/** What is known about the keys of the account. */
export type ApiKeysState =
	| { status: "loading" }
	| { status: "failed"; failure: ApiKeyFailure }
	| {
			status: "ready";
			list: ApiKeyList;
			/** Why the last finished load failed, or `null` if it succeeded. */
			reloadFailure: ApiKeyFailure | null;
	  };

const LOADING: ApiKeysState = { status: "loading" };

/**
 * Loads the API keys from `gateway`, and loads them again after each change,
 * also after a change that failed. During a later load, and after one that
 * fails, `state` keeps the list it has. Pass the same gateway object on every
 * render, because a new one drops the list and starts a new load.
 *
 * `create` and `revoke` reject with an {@link ApiKeyFailure}. A key that no
 * longer exists counts as revoked. `create` resolves before the new list arrives,
 * and `revoke` resolves after it. `retry` loads the list after a failure.
 *
 * The hook ignores a load that answers after the unmount.
 */
export function useApiKeys(gateway: ApiKeyGateway) {
	const [state, setState] = useState<ApiKeysState>(LOADING);
	const latestLoad = useRef(0);
	const activeGateway = useRef<ApiKeyGateway | null>(null);

	const load = useCallback(async () => {
		// A change can answer after the gateway changed or after the unmount.
		if (gateway !== activeGateway.current) return;
		latestLoad.current += 1;
		const thisLoad = latestLoad.current;
		const next = await gateway.listKeys().then(
			(list): ApiKeysState => ({
				status: "ready",
				list,
				reloadFailure: null,
			}),
			(error): ApiKeysState => ({
				status: "failed",
				failure: toApiKeyFailure(error),
			}),
		);
		// An older load can answer last, and its list misses the newest change.
		if (thisLoad !== latestLoad.current) return;
		setState((held) =>
			next.status === "failed" && held.status === "ready"
				? { ...held, reloadFailure: next.failure }
				: next,
		);
	}, [gateway]);

	const retry = useCallback(() => {
		if (gateway === activeGateway.current) {
			setState((held) => (held.status === "ready" ? held : LOADING));
		}
		return load();
	}, [gateway, load]);

	useEffect(() => {
		activeGateway.current = gateway;
		// A new gateway can belong to another account, so its load drops the old list.
		setState(LOADING);
		load();
		return () => {
			activeGateway.current = null;
			latestLoad.current += 1;
		};
	}, [gateway, load]);

	const create = async (name: KeyName): Promise<CreatedApiKey> => {
		try {
			return await gateway.createKey(name);
		} catch (error) {
			throw toApiKeyFailure(error);
		} finally {
			// A failed request can still have changed the keys. Without `await`, the
			// caller gets the full key at once, even if the load does not answer.
			load();
		}
	};

	const revoke = async (id: string): Promise<void> => {
		try {
			await gateway.revokeKey(id);
		} catch (error) {
			if (!(error instanceof UnknownApiKey)) {
				// Without `await`, the caller gets the failure at once.
				load();
				throw toApiKeyFailure(error);
			}
		}
		await load();
	};

	return { state, retry, create, revoke };
}
