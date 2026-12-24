import { useEffect, useState } from "react";

import { useStatementLayoutSource } from "../contexts/CompanySourceContext";
import type { StatementLayoutSource } from "../lib/company/source";
import type { StatementLayouts } from "../lib/company/statementLayouts";

/** The state of one load of the statement layouts. */
export type StatementLayoutsState =
	| { readonly status: "loading" }
	| { readonly status: "loaded"; readonly layouts: StatementLayouts }
	| { readonly status: "failed"; readonly error: unknown };

/** A finished load, with the source that started it. */
interface Settled {
	readonly source: StatementLayoutSource;
	readonly state: StatementLayoutsState;
}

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
	const [settled, setSettled] = useState<Settled | null>(null);

	useEffect(() => {
		let current = true;
		const finish = (state: StatementLayoutsState) => {
			if (current) setSettled({ source, state });
		};
		// Deviation from `async`/`await`: an effect callback cannot be `async`,
		// and `.then` with two handlers leaves no rejection unhandled.
		source.layouts().then(
			(layouts) => finish({ status: "loaded", layouts }),
			(error: unknown) => finish({ status: "failed", error }),
		);
		return () => {
			current = false;
		};
	}, [source]);

	return settled?.source === source ? settled.state : { status: "loading" };
}
