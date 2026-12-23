import { useCallback, useEffect, useState } from "react";

import { useScreenerSource } from "../contexts/ScreenerSourceContext";
import type { ScreenerSnapshot, ScreenerSource } from "../lib/screener/source";

/** The state of one load of the screener data. */
export type ScreenerSnapshotState =
	| { readonly status: "loading" }
	| { readonly status: "loaded"; readonly snapshot: ScreenerSnapshot }
	| { readonly status: "failed"; readonly error: unknown };

/** What `useScreenerSnapshot` returns: the state, and a way to load again. */
export interface ScreenerSnapshotLoad {
	readonly state: ScreenerSnapshotState;
	/** Starts a new load. The state returns to `loading` until it settles. */
	readonly retry: () => void;
}

/**
 * The loaded state of each source, for as long as the source lives. A reader
 * who returns to the screener sees the rows at once.
 */
const loadedStates = new WeakMap<ScreenerSource, ScreenerSnapshotState>();

/** A finished load, with the source and the attempt that started it. */
interface Settled {
	readonly source: ScreenerSource;
	readonly attempt: number;
	readonly state: ScreenerSnapshotState;
}

/**
 * Loads the screener data from the source of the nearest
 * `ScreenerSourceProvider`, and returns the state of the load.
 *
 * The state is `loading` until the source answers, then `loaded` with the
 * snapshot, or `failed` with the error of the source. A source that throws
 * instead of rejecting gives `failed` too.
 *
 * The hook remembers the snapshot of a source, so a later mount with the same
 * source starts as `loaded` and does not load the file again. A reload of the
 * site forgets it.
 *
 * The hook ties each load to the source instance and to the attempt. A new
 * source or a call of `retry` returns the state to `loading` and calls the
 * source again. The hook ignores a result that arrives after either changed
 * or after the component unmounted.
 *
 * @throws Error when used outside a `ScreenerSourceProvider`.
 */
export function useScreenerSnapshot(): ScreenerSnapshotLoad {
	const source = useScreenerSource();
	const [attempt, setAttempt] = useState(0);
	const [settled, setSettled] = useState<Settled | null>(null);

	useEffect(() => {
		if (attempt === 0 && loadedStates.has(source)) return;
		let current = true;
		const finish = (state: ScreenerSnapshotState) => {
			if (state.status === "loaded") loadedStates.set(source, state);
			if (current) setSettled({ source, attempt, state });
		};
		// Deviation from `async`/`await`: an effect callback cannot be `async`,
		// and `.then` with two handlers leaves no rejection unhandled.
		try {
			source.load().then(
				(snapshot) => finish({ status: "loaded", snapshot }),
				(error: unknown) => finish({ status: "failed", error }),
			);
		} catch (error) {
			// A source that throws instead of rejecting is an adapter defect. The
			// hook maps it to `failed` and keeps it inside the effect.
			finish({ status: "failed", error });
		}
		return () => {
			current = false;
		};
	}, [source, attempt]);

	const retry = useCallback(() => setAttempt((previous) => previous + 1), []);
	const isCurrent =
		settled !== null &&
		settled.source === source &&
		settled.attempt === attempt;
	if (isCurrent) return { state: settled.state, retry };
	const remembered = attempt === 0 ? loadedStates.get(source) : undefined;
	return { state: remembered ?? { status: "loading" }, retry };
}
