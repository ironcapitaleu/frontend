import { useEffect, useEffectEvent, useState } from "react";

import { useCompanySource } from "../contexts/CompanySourceContext";
import { usePageTravel } from "../contexts/PageTravelContext";
import type { CompanyFile } from "../lib/company/companyFile";
import { MissingCompany } from "../lib/company/errors";
import type { CompanySource } from "../lib/company/source";
import { Ticker } from "../lib/domain/ticker";

/** The state of one load of a company file. `useCompanyFile` returns it. */
export type CompanyFileState =
	| { readonly status: "loading" }
	| { readonly status: "loaded"; readonly file: CompanyFile }
	| { readonly status: "missing"; readonly error: MissingCompany }
	| { readonly status: "failed"; readonly error: unknown };

/** A finished load, with the source and the symbol that started it. */
interface Settled {
	readonly source: CompanySource;
	readonly symbol: string;
	readonly state: CompanyFileState;
}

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
	const [settled, setSettled] = useState<Settled | null>(null);

	// The wait is no reason to load, so a new wait does not start a new load.
	const waitForStill = useEffectEvent(() => whenStill());

	useEffect(() => {
		let current = true;
		const finish = async (state: CompanyFileState) => {
			await waitForStill();
			if (current) {
				setSettled({ source, symbol, state });
			}
		};
		// Deviation from "parse once at the boundary": the hook parses the symbol
		// again, so the effect depends on the string and not on the `Ticker`
		// instance. `ticker.value` is already normalised, so this parse cannot throw.
		const load = () => source.load(Ticker.parse(symbol));
		// Deviation from `async`/`await`: an effect callback cannot be `async`,
		// and `.then` with two handlers leaves no rejection unhandled.
		try {
			load().then(
				(file) => finish({ status: "loaded", file }),
				(error: unknown) => finish(failure(error)),
			);
		} catch (error) {
			// A source that throws instead of rejecting is an adapter defect. The
			// hook maps it to `failed` and keeps it inside the effect.
			finish(failure(error));
		}
		return () => {
			current = false;
		};
	}, [source, symbol]);

	const isCurrent =
		settled !== null && settled.source === source && settled.symbol === symbol;
	return isCurrent ? settled.state : { status: "loading" };
}

function failure(error: unknown): CompanyFileState {
	return error instanceof MissingCompany
		? { status: "missing", error }
		: { status: "failed", error };
}
