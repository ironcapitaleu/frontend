import { useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router";

import { companyAddress } from "../lib/head/pageHead";

/**
 * Shows each new page from its top. The router changes the page and keeps the scroll position, so a
 * press on a link far down a long page opens the next page far down too. Back and Forward keep the
 * place that the browser restores. The tabs of a company count as one page, so a change of the tab
 * keeps the place. On an address with a `#`, `useScrollToHash` scrolls to the part afterwards.
 */
export function useScrollToTop(): void {
	const { pathname } = useLocation();
	const navigation = useNavigationType();
	const page = companyAddress(pathname)?.symbol ?? pathname;

	// A layout effect, so the first paint of the new page is at the top.
	// biome-ignore lint/correctness/useExhaustiveDependencies: only a new page scrolls, not a new kind of navigation.
	useLayoutEffect(() => {
		if (navigation === "POP") return;
		window.scrollTo({ top: 0, behavior: "instant" });
	}, [page]);
}
