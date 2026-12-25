import { useCallback, useEffect, useState } from "react";

import type { ApiUsage, UsageGateway } from "../lib/usage/gateway";

/** What is known about the API calls of the account. */
export type ApiUsageState =
	| { readonly status: "loading" }
	| { readonly status: "failed" }
	| { readonly status: "ready"; readonly usage: ApiUsage };

/** A finished load, with the gateway and the attempt that started it. */
interface Settled {
	readonly gateway: UsageGateway;
	readonly attempt: number;
	readonly state: ApiUsageState;
}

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
	const [attempt, setAttempt] = useState(0);
	const [settled, setSettled] = useState<Settled | null>(null);

	useEffect(() => {
		let ignored = false;
		const settle = (state: ApiUsageState) => {
			if (!ignored) setSettled({ gateway, attempt, state });
		};
		// An effect cannot be `async`, so this load uses `then`.
		gateway.readUsage().then(
			(usage) => settle({ status: "ready", usage }),
			() => settle({ status: "failed" }),
		);
		return () => {
			ignored = true;
		};
	}, [gateway, attempt]);

	const retry = useCallback(() => setAttempt((previous) => previous + 1), []);

	const isCurrent = settled?.gateway === gateway && settled.attempt === attempt;
	const state: ApiUsageState = isCurrent
		? settled.state
		: { status: "loading" };
	return { state, retry };
}
