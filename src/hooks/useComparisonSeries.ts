import { useEffect, useRef, useState } from "react";

import { useCompanySource } from "../contexts/CompanySourceContext";
import { MissingCompany } from "../lib/company/errors";
import type { CompanySource } from "../lib/company/source";
import { InvalidTicker, Ticker } from "../lib/domain/ticker";
import {
	type ComparisonCompany,
	toComparisonCompany,
} from "../lib/sideBySide/series";

/** How the load of one company ended. */
type Outcome =
	| { readonly status: "loaded"; readonly company: ComparisonCompany }
	| {
			readonly status: "missing";
			readonly error: MissingCompany | InvalidTicker;
	  }
	| { readonly status: "failed"; readonly error: unknown };

/**
 * The state of one slot of Side by Side.
 *
 * `inSlotCurrency` of a loaded company is `false` when its currency differs
 * from the currency of the loaded company in the lowest slot. The page marks
 * such a company and draws no line for it.
 */
export type ComparisonSlot =
	| { readonly status: "loading" }
	| {
			readonly status: "loaded";
			readonly company: ComparisonCompany;
			readonly inSlotCurrency: boolean;
	  }
	| Exclude<Outcome, { status: "loaded" }>;

/** The slots of Side by Side, and whether every company has loaded or failed. */
export interface ComparisonSeries {
	/** One entry per slot, in slot order. `null` is a free slot. */
	readonly slots: readonly (ComparisonSlot | null)[];
	/** `true` when no slot is loading. */
	readonly settled: boolean;
}

/** The outcomes of one source, by the symbol that started each load. */
interface Outcomes {
	readonly source: CompanySource;
	readonly bySymbol: ReadonlyMap<string, Outcome>;
}

/**
 * Loads the company of each slot through the source of the nearest
 * `CompanySourceProvider`, and maps each company file to the series of Side
 * by Side (DESIGN.md §9, "Data").
 *
 * The hook loads all companies in parallel, and each symbol once. A slot that
 * a reader adds starts one new load and leaves the other companies as they
 * are. A ticker that no company has, or that `Ticker.parse` rejects, gives the
 * `missing` state. Every other error gives `failed`, such as a failed fetch
 * or a company file with an unknown `schema_version`.
 *
 * @param tickers - The ticker of each slot, in slot order. `null` is a free slot.
 * @throws Error when used outside a `CompanySourceProvider`.
 */
export function useComparisonSeries(
	tickers: readonly (string | null)[],
): ComparisonSeries {
	const source = useCompanySource();
	const symbols = tickers.map((ticker) =>
		ticker === null ? null : ticker.trim().toUpperCase(),
	);
	const symbolsKey = symbols.join(",");
	const [outcomes, setOutcomes] = useState<Outcomes>({
		source,
		bySymbol: new Map(),
	});
	const requested = useRef<{ source: CompanySource; symbols: Set<string> }>({
		source,
		symbols: new Set(),
	});

	useEffect(() => {
		if (requested.current.source !== source) {
			requested.current = { source, symbols: new Set() };
		}
		const started = requested.current;
		const settle = (symbol: string, outcome: Outcome) => {
			if (requested.current === started) {
				setOutcomes((previous) => ({
					source,
					bySymbol: new Map(
						previous.source === source ? previous.bySymbol : [],
					).set(symbol, outcome),
				}));
			}
		};
		for (const symbol of symbolsKey.split(",")) {
			if (symbol !== "" && !started.symbols.has(symbol)) {
				started.symbols.add(symbol);
				loadCompany(source, symbol).then((outcome) => settle(symbol, outcome));
			}
		}
	}, [source, symbolsKey]);

	const bySymbol =
		outcomes.source === source ? outcomes.bySymbol : new Map<string, Outcome>();
	return toSeries(
		symbols.map((symbol) =>
			symbol === null ? null : (bySymbol.get(symbol) ?? null),
		),
		symbols,
	);
}

/** Loads one company and maps every error to an outcome, so the promise never rejects. */
async function loadCompany(
	source: CompanySource,
	symbol: string,
): Promise<Outcome> {
	try {
		const file = await source.load(Ticker.parse(symbol));
		return { status: "loaded", company: toComparisonCompany(file, symbol) };
	} catch (error) {
		if (error instanceof MissingCompany || error instanceof InvalidTicker) {
			return { status: "missing", error };
		}
		return { status: "failed", error };
	}
}

/**
 * Builds the slots from the outcome of each slot, and applies the currency
 * rule. An outcome of `null` under a symbol is a load that has not ended.
 */
function toSeries(
	outcomes: readonly (Outcome | null)[],
	symbols: readonly (string | null)[],
): ComparisonSeries {
	const slotCurrency = outcomes.find((outcome) => outcome?.status === "loaded");
	const currency =
		slotCurrency?.status === "loaded" ? slotCurrency.company.currency : null;
	const slots = outcomes.map((outcome, index): ComparisonSlot | null => {
		if (symbols[index] === null) {
			return null;
		}
		if (outcome === null) {
			return { status: "loading" };
		}
		if (outcome.status === "loaded") {
			return {
				...outcome,
				inSlotCurrency: outcome.company.currency === currency,
			};
		}
		return outcome;
	});
	return {
		slots,
		settled: slots.every((slot) => slot?.status !== "loading"),
	};
}
