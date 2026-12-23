import {
	type Dispatch,
	type MutableRefObject,
	type SetStateAction,
	useCallback,
	useEffect,
	useEffectEvent,
	useRef,
	useState,
} from "react";

import { useCompanySource } from "../contexts/CompanySourceContext";
import { usePageTravel } from "../contexts/PageTravelContext";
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
 * from the currency of the loaded company in the lowest slot (DESIGN.md §9,
 * "Data"). The value is final once `settled` is `true`.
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
	/**
	 * Loads the company of `ticker` again, such as after a failed fetch. Its
	 * slots return to `loading`, and a result of an earlier load of the ticker
	 * no longer counts.
	 */
	readonly retry: (ticker: string) => void;
}

/**
 * The loads that a source started, by symbol. Each load has its own token,
 * so a result counts only while its token is still the one in the map.
 */
interface Loads {
	readonly source: CompanySource;
	readonly tokens: Map<string, object>;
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
 * The hook loads all companies in parallel, and each symbol once until
 * `retry` asks for it again. A slot that a reader adds starts one new load and
 * leaves the other companies as they are. A ticker that no company has, or
 * that `Ticker.parse` rejects, gives the `missing` state. Every other error
 * gives `failed`, such as a failed fetch or a company file with an unknown
 * `schema_version`.
 *
 * If a company arrives while the mark travels between two pages, its slot stays
 * `loading` until the travel ends.
 *
 * @param tickers - The ticker of each slot, in slot order. `null` is a free slot.
 * @throws Error when used outside a `CompanySourceProvider`.
 */
export function useComparisonSeries(
	tickers: readonly (string | null)[],
): ComparisonSeries {
	const source = useCompanySource();
	const { whenStill } = usePageTravel();
	const symbols = tickers.map((ticker) =>
		ticker === null ? null : toSymbol(ticker),
	);
	const symbolsKey = JSON.stringify(symbols);
	const [outcomes, setOutcomes] = useState<Outcomes>({
		source,
		bySymbol: new Map(),
	});
	const loads = useRef<Loads>({ source, tokens: new Map() });

	// The wait is no reason to load, so a new wait does not start a new load.
	const waitForStill = useEffectEvent(() => whenStill());

	useEffect(() => {
		if (loads.current.source !== source) {
			loads.current = { source, tokens: new Map() };
		}
		const wanted = JSON.parse(symbolsKey) as (string | null)[];
		for (const symbol of wanted) {
			if (symbol !== null && !loads.current.tokens.has(symbol)) {
				startLoad(loads, symbol, setOutcomes, waitForStill);
			}
		}
	}, [source, symbolsKey]);

	const retry = useCallback(
		(ticker: string) => {
			const symbol = toSymbol(ticker);
			setOutcomes((previous) => {
				const bySymbol = new Map(previous.bySymbol);
				bySymbol.delete(symbol);
				return { source: previous.source, bySymbol };
			});
			startLoad(loads, symbol, setOutcomes, whenStill);
		},
		[whenStill],
	);

	const bySymbol =
		outcomes.source === source ? outcomes.bySymbol : new Map<string, Outcome>();
	const series = toSeries(
		symbols.map((symbol) =>
			symbol === null ? null : (bySymbol.get(symbol) ?? null),
		),
		symbols,
	);
	return { ...series, retry };
}

/**
 * Starts a load of `symbol` through the source of `loads`, under a new token.
 * Its outcome waits for `whenStill`.
 */
function startLoad(
	loads: MutableRefObject<Loads>,
	symbol: string,
	setOutcomes: Dispatch<SetStateAction<Outcomes>>,
	whenStill: () => Promise<void>,
): void {
	const { source, tokens } = loads.current;
	const token = {};
	tokens.set(symbol, token);
	loadCompany(source, symbol).then(async (outcome) => {
		await whenStill();
		if (loads.current.tokens.get(symbol) === token) {
			setOutcomes((previous) => ({
				source,
				bySymbol: new Map(
					previous.source === source ? previous.bySymbol : [],
				).set(symbol, outcome),
			}));
		}
	});
}

/** Writes a ticker the way the hook keys its loads: trimmed and in upper case. */
function toSymbol(ticker: string): string {
	return ticker.trim().toUpperCase();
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
): Omit<ComparisonSeries, "retry"> {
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
