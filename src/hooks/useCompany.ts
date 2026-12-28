import { useCallback } from "react";

import { useCompanyGateway } from "../contexts/CompanyGatewayContext";
import { MissingCompany } from "../lib/company/errors";
import type { CompanyGateway } from "../lib/company/gateway";
import { completeSections } from "../lib/company/metrics";
import type { CompanySections, CompletedSections } from "../lib/company/types";
import { Ticker } from "../lib/domain/ticker";
import { useLoad } from "./useLoad";

/** Names one section that the port returns, such as `overview`. */
export type CompanySectionKey = keyof CompanySections;

/** The data of one section after it loaded. */
export type SectionData<K extends CompanySectionKey> = NonNullable<
	CompanySections[K]
>;

/** The state of one section load. `useCompany` returns it. */
export type CompanyState<K extends CompanySectionKey> =
	| { readonly status: "loading" }
	| {
			readonly status: "loaded";
			/** The section, with its quarterly tables completed. */
			readonly data: SectionData<K>;
			/** The completed sections that the metric functions take. Only `data` is not `null`. */
			readonly sections: CompletedSections;
	  }
	| { readonly status: "missing"; readonly error: MissingCompany }
	| { readonly status: "failed"; readonly error: unknown };

const loaders: {
	[K in CompanySectionKey]: (
		gateway: CompanyGateway,
		ticker: Ticker,
	) => Promise<SectionData<K>>;
} = {
	masthead: (gateway, ticker) => gateway.getMasthead(ticker),
	overview: (gateway, ticker) => gateway.getOverview(ticker),
	financials: (gateway, ticker) => gateway.getFinancials(ticker),
	valuation: (gateway, ticker) => gateway.getValuation(ticker),
	shareholderReturns: (gateway, ticker) =>
		gateway.getShareholderReturns(ticker),
	relationships: (gateway, ticker) => gateway.getRelationships(ticker),
	management: (gateway, ticker) => gateway.getManagement(ticker),
	filings: (gateway, ticker) => gateway.getFilings(ticker),
};

const noSections: CompanySections = {
	masthead: null,
	overview: null,
	financials: null,
	valuation: null,
	shareholderReturns: null,
	relationships: null,
	management: null,
	filings: null,
};

const LOADING = { status: "loading" } as const;

/**
 * Loads one section of a company from the gateway of the nearest
 * `CompanyGatewayProvider`, and returns the state of the load.
 *
 * The state has one of four statuses:
 * - `loading` until the gateway answers.
 * - `loaded` with the section in `data`, after `completeSections` completed it.
 * - `missing` with the `MissingCompany` error, when `getMasthead` knows no
 *   company for the ticker.
 * - `failed` with the error, for every other error of the gateway, also if a
 *   gateway method throws instead of rejecting. If `completeSections` throws,
 *   the state is `failed` too. A section other than `masthead` never gives
 *   `missing`. If that section rejects with `MissingCompany`, the state is
 *   `failed`. The page reads the missing state from the `masthead` load alone.
 *
 * The hook ties each load to the symbol in `ticker.value`. When the symbol or
 * the section changes, the state returns to `loading` and the hook calls the
 * gateway again. A new `Ticker` instance with the same symbol starts no new
 * load. The hook ignores a result that arrives after the symbol changed or
 * after the component unmounted.
 *
 * The hook also ties each load to the gateway instance. A new gateway instance
 * starts every load again. So the gateway of the provider must stay the same
 * object across renders.
 *
 * @throws Error when used outside a `CompanyGatewayProvider`.
 */
export function useCompany<K extends CompanySectionKey>(
	ticker: Ticker,
	section: K,
): CompanyState<K> {
	const gateway = useCompanyGateway();
	const symbol = ticker.value;

	const load = useCallback(async (): Promise<CompanyState<K>> => {
		// Deviation from "parse once at the boundary": the hook parses the symbol
		// again, so `load` depends on the string and not on the `Ticker` instance.
		// `ticker.value` is already normalised, so this parse cannot throw.
		const parsed = Ticker.parse(symbol);
		try {
			return settle(section, { data: await loaders[section](gateway, parsed) });
		} catch (error) {
			return settle(section, { error });
		}
	}, [gateway, symbol, section]);

	return useLoad(load).state ?? LOADING;
}

function settle<K extends CompanySectionKey>(
	section: K,
	outcome: { data: SectionData<K> } | { error: unknown },
): CompanyState<K> {
	if ("data" in outcome) {
		const sections = completeSections({
			...noSections,
			[section]: outcome.data,
		});
		return {
			status: "loaded",
			data: sections[section] as SectionData<K>,
			sections,
		};
	}
	// Only `masthead` reports the missing state. Every other section maps
	// `MissingCompany` to `failed`, and the page reads the missing state from
	// the `masthead` load.
	if (outcome.error instanceof MissingCompany && section === "masthead") {
		return { status: "missing", error: outcome.error };
	}
	return { status: "failed", error: outcome.error };
}
