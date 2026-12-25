import { useCallback } from "react";

import type { ApiUsage, UsageGateway } from "../lib/usage/gateway";
import { useLoad } from "./useLoad";

/** What is known about the API calls of the account. */
export type ApiUsageState =
	| { readonly status: "loading" }
	| { readonly status: "failed" }
	| { readonly status: "ready"; readonly usage: ApiUsage };

const LOADING: ApiUsageState = { status: "loading" };

/**
 * Loads the API calls of the account from `gateway`. `state` is `loading` until
 * the gateway answers, then `ready` with the usage, or `failed`.
 *
 * `retry` starts a new load and returns `state` to `loading`, also after a load
 * that succeeded. Pass the same `gateway` object on every render, because a new
 * one does the same.
 *
 * The hook ignores an answer that arrives after the unmount, or for an old
 * gateway or an old attempt.
 */
export function useApiUsage(gateway: UsageGateway) {
	const load = useCallback(async (): Promise<ApiUsageState> => {
		try {
			return { status: "ready", usage: await gateway.readUsage() };
		} catch {
			return { status: "failed" };
		}
	}, [gateway]);

	const { state, retry } = useLoad(load);
	return { state: state ?? LOADING, retry };
}
