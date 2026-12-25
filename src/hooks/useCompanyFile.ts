import { useCallback } from "react";

import { useCompanySource } from "../contexts/CompanySourceContext";
import { usePageTravel } from "../contexts/PageTravelContext";
import type { CompanyFile } from "../lib/company/companyFile";
import { MissingCompany } from "../lib/company/errors";
import { Ticker } from "../lib/domain/ticker";
import { useLoad } from "./useLoad";

/** The state of one load of a company file. `useCompanyFile` returns it. */
export type CompanyFileState =
	| { readonly status: "loading" }
	| { readonly status: "loaded"; readonly file: CompanyFile }
	| { readonly status: "missing"; readonly error: MissingCompany }
	| { readonly status: "failed"; readonly error: unknown };

const LOADING: CompanyFileState = { status: "loading" };

/**
 * Loads the company file of `ticker` from the source of the nearest
 * `CompanySourceProvider`, and returns the state of the load.
 *
 * The state has one of four statuses:
 * - `loading` until the source answers.
 * - `loaded` with the sections in `file`.
 * - `missing` with the `MissingCompany` error, when no company has the ticker.
 * - `failed` with the error of the source, for every other error.
 *
 * A source that throws instead of rejecting gives the same states.
 *
 * The hook ties each load to the source instance and to the symbol in
 * `ticker.value`. When either changes, the state returns to `loading` and the
 * hook calls the source again. A new `Ticker` instance with the same symbol
 * starts no new load. The hook ignores a result that arrives after the symbol
 * changed or after the component unmounted.
 *
 * If the source answers while the mark travels between two pages, the state
 * stays `loading` until the travel ends. The page then draws no charts on the way.
 *
 * @throws Error when used outside a `CompanySourceProvider`.
 */
export function useCompanyFile(ticker: Ticker): CompanyFileState {
	const source = useCompanySource();
	const symbol = ticker.value;
	const { whenStill } = usePageTravel();

	const load = useCallback(async (): Promise<CompanyFileState> => {
		// Deviation from "parse once at the boundary": the hook parses the symbol
		// again, so `load` depends on the string and not on the `Ticker` instance.
		// `ticker.value` is already normalised, so this parse cannot throw.
		const parsed = Ticker.parse(symbol);
		try {
			return { status: "loaded", file: await source.load(parsed) };
		} catch (error) {
			return failure(error);
		}
	}, [source, symbol]);

	return useLoad(load, whenStill).state ?? LOADING;
}

function failure(error: unknown): CompanyFileState {
	return error instanceof MissingCompany
		? { status: "missing", error }
		: { status: "failed", error };
}
