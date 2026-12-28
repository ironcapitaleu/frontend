import {
	cleanFocus,
	SIDE_BY_SIDE_SLOT_COUNT,
	type SideBySideView,
} from "./url";

/**
 * The index of the lowest free slot of `companies`, or `-1` when
 * every slot is held.
 */
export function lowestFreeSlot(companies: SideBySideView["companies"]): number {
	const free = companies.indexOf(null);
	if (free !== -1) return free;
	return companies.length < SIDE_BY_SIDE_SLOT_COUNT ? companies.length : -1;
}

/**
 * Puts the known company `ticker` in the lowest free slot of `view`. Returns
 * `view` as it is when every slot is held.
 */
export function addCompany(
	view: SideBySideView,
	ticker: string,
): SideBySideView {
	const slot = lowestFreeSlot(view.companies);
	if (slot === -1) return view;
	const companies = [...view.companies];
	companies[slot] = { ticker, known: true };
	return { ...view, companies };
}

/**
 * Frees the slot at `index`, and takes its company out of the focus. The
 * other companies keep their slots.
 */
export function removeCompany(
	view: SideBySideView,
	index: number,
): SideBySideView {
	const companies = view.companies.map((entry, slot) =>
		slot === index ? null : entry,
	);
	return { ...view, companies, focus: cleanFocus(view.focus, companies) };
}

/**
 * The focus after the chips or the chart ask for `next`. A ticker of `focus`
 * that cannot take the focus now, such as a failed file or another currency,
 * stays after `next`, so it returns to the focus when it can. An empty `next`
 * clears the focus, with those tickers too.
 *
 * @param focus - The focus of the view.
 * @param next - The tickers that take the focus.
 * @param drawing - The tickers of the loaded companies in the currency of the chart.
 */
export function nextFocus(
	focus: readonly string[],
	next: readonly string[],
	drawing: readonly string[],
): string[] {
	if (next.length === 0) return [];
	return [...next, ...focus.filter((ticker) => !drawing.includes(ticker))];
}
