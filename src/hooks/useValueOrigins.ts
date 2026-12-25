import { useCallback } from "react";

import { useValueOriginSource } from "../contexts/CompanySourceContext";
import type { ValueOrigin } from "../lib/company/companyFile";
import { useLoad } from "./useLoad";

/** The state of one load of the origins of a company's values. */
export type ValueOriginsState =
	| { readonly status: "loading" }
	| { readonly status: "loaded"; readonly origins: readonly ValueOrigin[] }
	| { readonly status: "failed"; readonly error: unknown };

const LOADING: ValueOriginsState = { status: "loading" };

/**
 * Loads the origins of the values of the company `cik` from the origin source
 * of the nearest `CompanySourceProvider`, and returns the state of the load and
 * `retry`, which starts the load again.
 *
 * The hook asks the source only while `wanted` is true. Until then, and until
 * the source answers, the state is `loading`. So a page pays for the facts only
 * when a reader opens them. The hook ignores an answer that arrives after the
 * company changed or after the component unmounted.
 *
 * @throws Error when used outside a `CompanySourceProvider`.
 */
export function useValueOrigins(cik: string, wanted: boolean) {
	const source = useValueOriginSource();
	const load = useCallback(async (): Promise<ValueOriginsState> => {
		if (!wanted) return LOADING;
		try {
			return { status: "loaded", origins: await source.origins(cik) };
		} catch (error) {
			return { status: "failed", error };
		}
	}, [source, cik, wanted]);

	const { state, retry } = useLoad(load);
	return { state: state ?? LOADING, retry };
}
