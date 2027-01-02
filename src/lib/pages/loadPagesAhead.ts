import { afterTravel } from "../brand/still";
import { onFirstUse } from "./firstUse";
import { loadEveryPage } from "./pageOnDemand";

/** Runs `work` when the browser has no other work. Safari lacks `requestIdleCallback`. */
function whenIdle(work: () => void): void {
	if (typeof window.requestIdleCallback === "function") {
		window.requestIdleCallback(work, { timeout: 2000 });
	} else {
		window.setTimeout(work, 200);
	}
}

/**
 * Loads the code of the other pages once the visitor uses the page, so the next page opens without a
 * wait. If the mark travels, the load starts after that, so it takes no frame of the travel. The first
 * page stays light, because it loads only its own code. A load that fails here is silent: the page
 * loads its code again when the visitor opens it.
 *
 * @param load - Loads the pages. A test can give another one.
 * @returns A function that stops the wait for the first use.
 */
export function loadPagesAhead(load = loadEveryPage): () => void {
	return onFirstUse(() =>
		whenIdle(() => afterTravel(() => load().catch(() => {}))),
	);
}
