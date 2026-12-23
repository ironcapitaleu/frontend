import { useCallback, useEffect, useEffectEvent, useState } from "react";

import { useCompanyListSource } from "../contexts/CompanySourceContext";
import { usePageTravel } from "../contexts/PageTravelContext";
import type { CompanyListSource, CompanyListing } from "../lib/company/source";

/** The state of one load of the list of companies. */
export type CompanyListState =
	| { readonly status: "loading" }
	| { readonly status: "loaded"; readonly listings: readonly CompanyListing[] }
	| { readonly status: "failed"; readonly error: unknown };

/** What `useCompanyList` returns: the state, and a way to load again. */
export interface CompanyListLoad {
	readonly state: CompanyListState;
	/** Starts a new load. The state returns to `loading` until it settles. */
	readonly retry: () => void;
}

/** The options of `useCompanyList`. */
export interface CompanyListOptions {
	/**
	 * Whether the state stays `loading` until the travel of the mark ends. A page
	 * that draws much from the list sets it. The search does not, so a visitor
	 * can search at once. The default is `false`.
	 */
	readonly afterTravel?: boolean;
}

/** A finished load, with the source and the attempt that started it. */
interface Settled {
	readonly source: CompanyListSource;
	readonly attempt: number;
	readonly state: CompanyListState;
}

/**
 * Loads the list of companies from the list source of the nearest
 * `CompanySourceProvider`. The state is `loading` until the source answers,
 * then `loaded` with the listings, or `failed` with the error of the source.
 *
 * The hook ties each load to the source instance and to the attempt. A new
 * source or a call of `retry` returns the state to `loading` and asks the
 * source again. The hook ignores a result that arrives after either changed
 * or after the component unmounted.
 *
 * @throws Error when used outside a `CompanySourceProvider`.
 */
export function useCompanyList({
	afterTravel = false,
}: CompanyListOptions = {}): CompanyListLoad {
	const source = useCompanyListSource();
	const { whenStill } = usePageTravel();
	const [attempt, setAttempt] = useState(0);
	const [settled, setSettled] = useState<Settled | null>(null);

	// The wait is no reason to load, so a new wait does not start a new load.
	const waitForStill = useEffectEvent(async () => {
		if (afterTravel) await whenStill();
	});

	useEffect(() => {
		let current = true;
		const finish = async (state: CompanyListState) => {
			await waitForStill();
			if (current) setSettled({ source, attempt, state });
		};
		// Deviation from `async`/`await`: an effect callback cannot be `async`,
		// and `.then` with two handlers leaves no rejection unhandled.
		source.list().then(
			(listings) => finish({ status: "loaded", listings }),
			(error: unknown) => finish({ status: "failed", error }),
		);
		return () => {
			current = false;
		};
	}, [source, attempt]);

	const retry = useCallback(() => setAttempt((previous) => previous + 1), []);
	const isCurrent =
		settled !== null &&
		settled.source === source &&
		settled.attempt === attempt;
	return { state: isCurrent ? settled.state : { status: "loading" }, retry };
}
