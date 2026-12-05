import { useCallback, useEffect, useState } from "react";

import { useCompanySource } from "../contexts/CompanySourceContext";
import type { CompanyListing, CompanySource } from "../lib/company/source";

/** The state of the company list. `useCompanyListings` returns it. */
export type CompanyListingsState =
	| { readonly status: "idle" }
	| { readonly status: "loading" }
	| { readonly status: "loaded"; readonly listings: readonly CompanyListing[] }
	| { readonly status: "failed"; readonly error: unknown };

/** What `useCompanyListings` returns: the state, and a way to load again. */
export interface CompanyListingsLoad {
	readonly state: CompanyListingsState;
	/** Starts a new load. The state returns to `loading` until it settles. */
	readonly retry: () => void;
}

/** A finished load, with the source and the attempt that started it. */
interface Settled {
	readonly source: CompanySource;
	readonly attempt: number;
	readonly state: CompanyListingsState;
}

/**
 * Loads the company list from the source of the nearest
 * `CompanySourceProvider`, once `requested` is `true`.
 *
 * The state is `idle` while `requested` is `false`, so a page that never
 * needs the list requests no file. Once requested, the state is `loading`
 * until the source answers, then `loaded` with the listings, or `failed` with
 * the error of the source. A source that throws instead of rejecting gives
 * `failed` too.
 *
 * The hook ties each load to the source instance and to the attempt. A new
 * source or a call of `retry` starts a new load. The file adapter forgets a
 * failed request, so a retry asks for the file again. The hook ignores a
 * result that arrives after either changed or after the component unmounted.
 *
 * @throws Error when used outside a `CompanySourceProvider`.
 */
export function useCompanyListings(requested: boolean): CompanyListingsLoad {
	const source = useCompanySource();
	const [attempt, setAttempt] = useState(0);
	const [settled, setSettled] = useState<Settled | null>(null);

	useEffect(() => {
		if (!requested) {
			return;
		}
		let current = true;
		const finish = (state: CompanyListingsState) => {
			if (current) setSettled({ source, attempt, state });
		};
		// Deviation from `async`/`await`: an effect callback cannot be `async`,
		// and `.then` with two handlers leaves no rejection unhandled.
		try {
			source.listCompanies().then(
				(listings) => finish({ status: "loaded", listings }),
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
	}, [source, requested, attempt]);

	const retry = useCallback(() => setAttempt((previous) => previous + 1), []);
	if (!requested) {
		return { state: { status: "idle" }, retry };
	}
	const isCurrent =
		settled !== null &&
		settled.source === source &&
		settled.attempt === attempt;
	return { state: isCurrent ? settled.state : { status: "loading" }, retry };
}
