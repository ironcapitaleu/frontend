import { useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router";

import { companyAddress } from "../lib/head/pageHead";

/**
 * Shows each new page from its top. Without this hook, the router keeps the scroll position, and a
 * link far down a long page opens the next page far down too. On Back and Forward, the hook leaves
 * the place to the browser. The tabs of a company count as one page, so a change of the tab keeps
 * the place. On an address with a `#`, `useScrollToHash` then scrolls to the part, also after Back.
 */
export function useScrollToTop(): void {
	const { pathname } = useLocation();
	const navigation = useNavigationType();
	const page = companyAddress(pathname)?.symbol ?? pathname;

	// A layout effect runs before the first paint, so the new page shows at its top. It also runs
	// before the effect of `useScrollToHash`, so the scroll to a `#` comes last.
	// biome-ignore lint/correctness/useExhaustiveDependencies: only a new page scrolls, not a new kind of navigation.
	useLayoutEffect(() => {
		if (navigation === "POP") return;
		window.scrollTo({ top: 0, behavior: "instant" });
	}, [page]);
}
