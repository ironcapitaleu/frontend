import { useCallback } from "react";

import { useStatementLayoutSource } from "../contexts/CompanySourceContext";
import type { StatementLayouts } from "../lib/company/statementLayouts";
import { useLoad } from "./useLoad";

/** The state of one load of the statement layouts. */
export type StatementLayoutsState =
	| { readonly status: "loading" }
	| { readonly status: "loaded"; readonly layouts: StatementLayouts }
	| { readonly status: "failed"; readonly error: unknown };

const LOADING: StatementLayoutsState = { status: "loading" };

/**
 * Loads the statement layouts from the layout source of the nearest
 * `CompanySourceProvider`. The state is `loading` until the source answers,
 * then `loaded` with the layouts, or `failed` with the error of the source.
 *
 * The hook ties each load to the source instance, so a new source returns the
 * state to `loading`. The hook ignores a result that arrives after the source
 * changed or after the component unmounted.
 *
 * @throws Error when used outside a `CompanySourceProvider`.
 */
export function useStatementLayouts(): StatementLayoutsState {
	const source = useStatementLayoutSource();
	const load = useCallback(async (): Promise<StatementLayoutsState> => {
		try {
			return { status: "loaded", layouts: await source.layouts() };
		} catch (error) {
			return { status: "failed", error };
		}
	}, [source]);

	return useLoad(load).state ?? LOADING;
}
