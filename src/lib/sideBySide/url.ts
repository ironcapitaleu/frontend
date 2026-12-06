import type { CompanyListing } from "../company/source";

/**
 * The metrics of Side by Side, in the order of the metric strip. Each value is
 * the `metric` value of the URL (DESIGN.md §9, "URL").
 */
export const SIDE_BY_SIDE_METRICS = [
	"revenue",
	"operating-income",
	"net-income",
	"capital-expenditures",
	"free-cash-flow",
	"operating-margin",
] as const;

/** One metric of Side by Side. */
export type SideBySideMetric = (typeof SIDE_BY_SIDE_METRICS)[number];

/** The values of the `period` parameter. */
export const SIDE_BY_SIDE_PERIODS = ["annual", "quarterly"] as const;

/** The length of the periods that the charts show. */
export type SideBySidePeriod = (typeof SIDE_BY_SIDE_PERIODS)[number];

/** The values of the `scale` parameter. */
export const SIDE_BY_SIDE_SCALES = ["linear", "log"] as const;

/** The scale of the value axis of the main chart. */
export type SideBySideScale = (typeof SIDE_BY_SIDE_SCALES)[number];

/** The most companies that Side by Side holds, one per color slot. */
export const SIDE_BY_SIDE_SLOT_COUNT = 5;

/**
 * Finds the main ticker of the company that `ticker` names. The match ignores
 * case and covers every ticker of the company. Returns `null` when no company
 * has the ticker.
 */
export type MainTickerLookup = (ticker: string) => string | null;

/**
 * Builds the {@link MainTickerLookup} of a list of companies. Each ticker of a
 * company, in any case, finds the first ticker of that company.
 */
export function mainTickerLookup(
	listings: readonly CompanyListing[],
): MainTickerLookup {
	const mainTickers = new Map<string, string>();
	for (const { tickers } of listings) {
		for (const ticker of tickers) {
			mainTickers.set(ticker.toUpperCase(), tickers[0]);
		}
	}
	return (ticker) => mainTickers.get(ticker.toUpperCase()) ?? null;
}

/**
 * The company in one slot. `known` is `false` when no company has the ticker.
 * Such an entry keeps its slot until the reader removes it.
 */
export interface SideBySideEntry {
	/** The main ticker of a known company, or the entry in upper case. */
	readonly ticker: string;
	readonly known: boolean;
}

/**
 * The whole view of Side by Side, as its URL holds it. `companies` lists the
 * slots in order, and `null` is a free slot. Slot 1 draws in `chart-1`.
 */
export interface SideBySideView {
	readonly companies: readonly (SideBySideEntry | null)[];
	readonly metric: SideBySideMetric;
	readonly period: SideBySidePeriod;
	readonly scale: SideBySideScale;
	/** The main tickers of the focused companies, in slot order. Empty when no focus holds. */
	readonly focus: readonly string[];
}

/**
 * The view of a URL with no query string: no company, and each parameter at
 * its default.
 */
export const DEFAULT_SIDE_BY_SIDE_VIEW: SideBySideView = {
	companies: [],
	metric: "revenue",
	period: "annual",
	scale: "linear",
	focus: [],
};

/**
 * Turns the query string of `/side-by-side` into a clean view, by the rules of
 * DESIGN.md §9, "URL". The function writes each known ticker as the main
 * ticker, empties a second entry of the same company, drops entries after the
 * fifth and free slots at the end, and sets an unknown `metric`, `period`, or
 * `scale` to its default. In `focus`, it keeps the main tickers of held
 * companies in slot order, as {@link cleanFocus} does. Write the result back with
 * {@link writeSideBySideQuery}. If the written string differs from the URL,
 * the page replaces the URL with it.
 *
 * @param query - The query string, with or without the leading `?`.
 * @param lookup - Resolves a ticker to the main ticker of its company.
 */
export function parseSideBySideQuery(
	query: string,
	lookup: MainTickerLookup,
): SideBySideView {
	const params = new URLSearchParams(query);
	const companies = parseCompanies(params.get("companies") ?? "", lookup);
	const focus = (params.get("focus") ?? "")
		.split(",")
		.flatMap((text) => resolveEntry(text, lookup) ?? []);

	return {
		companies,
		focus: cleanFocus(focus, companies),
		metric: pickValue(
			params.get("metric"),
			SIDE_BY_SIDE_METRICS,
			DEFAULT_SIDE_BY_SIDE_VIEW.metric,
		),
		period: pickValue(
			params.get("period"),
			SIDE_BY_SIDE_PERIODS,
			DEFAULT_SIDE_BY_SIDE_VIEW.period,
		),
		scale: pickValue(
			params.get("scale"),
			SIDE_BY_SIDE_SCALES,
			DEFAULT_SIDE_BY_SIDE_VIEW.scale,
		),
	};
}

/**
 * Turns a view into the shortest query string that holds it, without the
 * leading `?`. The string leaves out each parameter at its default and the
 * free slots at the end. It keeps the commas of `companies` as they are, so
 * the view of DESIGN.md §9 writes `companies=AAPL,,NVDA&metric=free-cash-flow`.
 * The default view writes an empty string.
 */
export function writeSideBySideQuery(view: SideBySideView): string {
	const companies = dropTrailingFreeSlots(view.companies)
		.map((entry) => encodeURIComponent(entry?.ticker ?? ""))
		.join(",");
	const parts = [
		companies === "" ? null : `companies=${companies}`,
		writeUnlessDefault("metric", view.metric),
		writeUnlessDefault("period", view.period),
		writeUnlessDefault("scale", view.scale),
		view.focus.length === 0
			? null
			: `focus=${view.focus.map(encodeURIComponent).join(",")}`,
	];

	return parts.filter((part) => part !== null).join("&");
}

/**
 * Cleans a focus against the held companies (DESIGN.md §9, "URL"). The result
 * keeps the main tickers of known held companies once each, in slot order. It
 * is empty when no such ticker remains, or when it names every held company
 * with a known ticker.
 *
 * @param focus - Main tickers, or entries of known and unknown tickers.
 * @param companies - The slots of the view.
 */
export function cleanFocus(
	focus: readonly (SideBySideEntry | string)[],
	companies: readonly (SideBySideEntry | null)[],
): string[] {
	const named = new Set(
		focus.flatMap((one) =>
			typeof one === "string" ? [one] : one.known ? [one.ticker] : [],
		),
	);
	const known = companies.flatMap((entry) =>
		entry?.known ? [entry.ticker] : [],
	);
	const kept = known.filter((ticker) => named.has(ticker));
	return kept.length === known.length ? [] : kept;
}

function parseCompanies(
	raw: string,
	lookup: MainTickerLookup,
): (SideBySideEntry | null)[] {
	const seen = new Set<string>();
	// Emptying a second entry never moves a later entry, so the slice can come
	// first. The lookup then runs on five entries at most.
	const slots = raw
		.split(",")
		.slice(0, SIDE_BY_SIDE_SLOT_COUNT)
		.map((text): SideBySideEntry | null => {
			const entry = resolveEntry(text, lookup);
			if (entry === null || seen.has(entry.ticker)) {
				return null;
			}
			seen.add(entry.ticker);
			return entry;
		});

	return dropTrailingFreeSlots(slots);
}

function resolveEntry(
	text: string,
	lookup: MainTickerLookup,
): SideBySideEntry | null {
	const typed = text.trim().toUpperCase();
	if (typed === "") {
		return null;
	}
	const mainTicker = lookup(typed);

	return mainTicker === null
		? { ticker: typed, known: false }
		: { ticker: mainTicker.toUpperCase(), known: true };
}

function dropTrailingFreeSlots<Slot>(slots: readonly (Slot | null)[]) {
	let end = slots.length;
	while (end > 0 && slots[end - 1] === null) {
		end -= 1;
	}
	return slots.slice(0, end);
}

function pickValue<Value extends string>(
	raw: string | null,
	values: readonly Value[],
	fallback: Value,
): Value {
	return values.find((value) => value === raw) ?? fallback;
}

function writeUnlessDefault<Key extends "metric" | "period" | "scale">(
	key: Key,
	value: SideBySideView[Key],
): string | null {
	return value === DEFAULT_SIDE_BY_SIDE_VIEW[key] ? null : `${key}=${value}`;
}
