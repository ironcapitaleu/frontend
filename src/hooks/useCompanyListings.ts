import { useEffect, useState } from "react";

import { useCompanySource } from "../contexts/CompanySourceContext";
import type { CompanyListing, CompanySource } from "../lib/company/source";

/** The state of the company list. `useCompanyListings` returns it. */
export type CompanyListingsState =
	| { readonly status: "idle" }
	| { readonly status: "loading" }
	| { readonly status: "loaded"; readonly listings: readonly CompanyListing[] }
	| { readonly status: "failed"; readonly error: unknown };

/** A finished load, with the source that gave it. */
interface Settled {
	readonly source: CompanySource;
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
 * The hook ties each load to the source instance. A new source starts a new
 * load. The hook ignores a result that arrives after the source changed or
 * after the component unmounted.
 *
 * @throws Error when used outside a `CompanySourceProvider`.
 */
export function useCompanyListings(requested: boolean): CompanyListingsState {
	const source = useCompanySource();
	const [settled, setSettled] = useState<Settled | null>(null);

	useEffect(() => {
		if (!requested) {
			return;
		}
		let current = true;
		const finish = (state: CompanyListingsState) => {
			if (current) setSettled({ source, state });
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
	}, [source, requested]);

	if (!requested) {
		return { status: "idle" };
	}
	return settled?.source === source ? settled.state : { status: "loading" };
}
