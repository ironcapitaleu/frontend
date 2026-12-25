import { useEffect } from "react";
import { useLocation } from "react-router";

/**
 * Scrolls to the part of the page that the `#` of the address names, after each navigation to it.
 * The browser does this only when it loads a page, and not when the router changes the address.
 */
export function useScrollToHash(): void {
	const { hash, key } = useLocation();

	// `key` is new for each navigation, so a second press on the same link scrolls again.
	// biome-ignore lint/correctness/useExhaustiveDependencies: see above
	useEffect(() => {
		if (hash !== "") document.getElementById(hash.slice(1))?.scrollIntoView();
	}, [hash, key]);
}
