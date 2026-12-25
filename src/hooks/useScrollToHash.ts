import { useEffect } from "react";
import { useLocation } from "react-router";

import { usePageTravel } from "../contexts/PageTravelContext";

/**
 * Scrolls to the part of the page that the `#` of the address names, and moves the focus there, after
 * each navigation to it. The browser does this only when it loads a page, and not when the router
 * changes the address. During the travel from the home page the page is cut at the window, so the
 * scroll waits for its end. The part needs `tabIndex={-1}` to take the focus.
 */
export function useScrollToHash(): void {
	const { hash, key } = useLocation();
	const { isTraveling } = usePageTravel();

	// `key` is new for each navigation, so a second press on the same link scrolls again.
	// biome-ignore lint/correctness/useExhaustiveDependencies: see above
	useEffect(() => {
		if (isTraveling || hash === "") return;
		scrollToPart(hash.slice(1));
	}, [hash, key, isTraveling]);
}

/** Scrolls to the part of the page with this `id`, and moves the focus there. The address stays. */
export function scrollToPart(id: string): void {
	const target = document.getElementById(id);
	target?.scrollIntoView();
	target?.focus({ preventScroll: true });
}
