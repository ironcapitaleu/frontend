import { useCallback } from "react";

import { useCompanyListSource } from "../contexts/CompanySourceContext";
import { usePageTravel } from "../contexts/PageTravelContext";
import type { FiledListing } from "../lib/company/source";
import { useLoad } from "./useLoad";

/** The state of one load of the list of companies. */
export type CompanyListState =
	| { readonly status: "loading" }
	| { readonly status: "loaded"; readonly listings: readonly FiledListing[] }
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
	/**
	 * Whether to load only the active companies with a ticker, each with the one ticker of its
	 * address. The file is smaller. The default is `false`.
	 */
	readonly listedOnly?: boolean;
	/** Whether to load the list now. The state stays `loading` until then. The default is `true`. */
	readonly isNeeded?: boolean;
}

const LOADING: CompanyListState = { status: "loading" };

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
	listedOnly = false,
	isNeeded = true,
}: CompanyListOptions = {}): CompanyListLoad {
	const source = useCompanyListSource(listedOnly);
	const { whenStill } = usePageTravel();
	const load = useCallback(async (): Promise<CompanyListState> => {
		if (!isNeeded) return LOADING;
		try {
			return { status: "loaded", listings: await source.list() };
		} catch (error) {
			return { status: "failed", error };
		}
	}, [source, isNeeded]);

	const { state, retry } = useLoad(load, afterTravel ? whenStill : undefined);
	return { state: state ?? LOADING, retry };
}
