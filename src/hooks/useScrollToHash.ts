import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router";

import { usePageTravel } from "../contexts/PageTravelContext";

/** The key that the router gives to the first address of a visit. */
const FIRST_LOCATION_KEY = "default";

/**
 * Scrolls to the part of the page that the `#` of the address names, and moves the focus there, after
 * each navigation to it. The browser does this only when it loads a page, and not when the router
 * changes the address. During the travel from the home page the page is cut at the window, so the
 * scroll waits for its end. After Back or Forward it does nothing, because the browser returns to the
 * place that the visitor left. The part needs `tabIndex={-1}` to take the focus.
 */
export function useScrollToHash(): void {
	const { hash, key } = useLocation();
	const { isTraveling } = usePageTravel();
	// The first address of a visit also has the type "POP", and a shared link must lead to its part.
	const isReturn = useNavigationType() === "POP" && key !== FIRST_LOCATION_KEY;

	// `key` is new for each navigation, so a second press on the same link scrolls again.
	// biome-ignore lint/correctness/useExhaustiveDependencies: see above
	useEffect(() => {
		if (isTraveling || isReturn || hash === "") return;
		const target = document.getElementById(hash.slice(1));
		target?.scrollIntoView();
		target?.focus({ preventScroll: true });
	}, [hash, key, isReturn, isTraveling]);
}
