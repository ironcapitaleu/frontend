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
	| { status: "ready"; list: ApiKeyList };

const LOADING: ApiKeysState = { status: "loading" };

/**
 * Loads the API keys from `gateway`, and loads them again after each change.
 * During a later load, `state` keeps the list it has. Pass the same gateway
 * object on every render, because a new one starts a new load.
 *
 * `create` and `revoke` reject with an {@link ApiKeyFailure}. A key that no
 * longer exists counts as revoked. `retry` loads the list after a failure.
 */
export function useApiKeys(gateway: ApiKeyGateway) {
	const [state, setState] = useState<ApiKeysState>(LOADING);
	const latestLoad = useRef(0);

	const load = useCallback(async () => {
		latestLoad.current += 1;
		const thisLoad = latestLoad.current;
		const next = await gateway.listKeys().then(
			(list): ApiKeysState => ({ status: "ready", list }),
			(error): ApiKeysState => ({
				status: "failed",
				failure: toApiKeyFailure(error),
			}),
		);
		// An older load can answer last, and its list misses the newest change.
		if (thisLoad === latestLoad.current) setState(next);
	}, [gateway]);

	const retry = useCallback(() => {
		setState(LOADING);
		return load();
	}, [load]);

	useEffect(() => {
		retry();
		return () => {
			latestLoad.current += 1;
		};
	}, [retry]);

	const create = async (name: KeyName): Promise<CreatedApiKey> => {
		const created = await gateway.createKey(name).catch(rejectAsFailure);
		// The caller gets the full key at once, even if the new load fails.
		load();
		return created;
	};

	const revoke = async (id: string): Promise<void> => {
		await gateway.revokeKey(id).catch((error) => {
			if (!(error instanceof UnknownApiKey)) rejectAsFailure(error);
		});
		await load();
	};

	return { state, retry, create, revoke };
}

function rejectAsFailure(error: unknown): never {
	throw toApiKeyFailure(error);
}
