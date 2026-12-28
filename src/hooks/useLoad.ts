import { useCallback, useEffect, useEffectEvent, useState } from "react";

/** The end of a load, with the function and the attempt that started it. */
interface Held<State> {
	readonly load: () => Promise<State>;
	readonly attempt: number;
	readonly state: State;
}

/**
 * Runs `load` and returns the state it resolves to. `state` is `null` until then.
 *
 * Pass the same `load` function on every render, for example with `useCallback`,
 * because a new one starts a new load. `load` must turn a failure into a state. If
 * `load` rejects, `state` stays `null`.
 *
 * `retry` starts a new load, also after one that succeeded. A new load returns
 * `state` to `null`. `update` changes the state that the current `load` ended with. It
 * does nothing before that load ends, or if it comes from a render with an old `load`.
 *
 * The hook ignores an answer that arrives after the unmount, or for an old `load` or
 * an old attempt.
 */
export function useLoad<State>(
	load: () => Promise<State>,
	/** Delays the new state until its promise resolves. A new function starts no new load. */
	whenReady?: () => Promise<void>,
) {
	const [attempt, setAttempt] = useState(0);
	const [held, setHeld] = useState<Held<State> | null>(null);
	const waitUntilReady = useEffectEvent(async () => whenReady?.());

	useEffect(() => {
		let ignored = false;
		const run = async () => {
			const state = await load();
			await waitUntilReady();
			if (!ignored) setHeld({ load, attempt, state });
		};
		run();
		return () => {
			ignored = true;
		};
	}, [load, attempt]);

	const retry = useCallback(() => setAttempt((previous) => previous + 1), []);

	const update = (next: (state: State) => State) =>
		setHeld((latest) =>
			latest?.load === load ? { ...latest, state: next(latest.state) } : latest,
		);

	const isCurrent = held?.load === load && held.attempt === attempt;
	return { state: isCurrent ? held.state : null, retry, update };
}
