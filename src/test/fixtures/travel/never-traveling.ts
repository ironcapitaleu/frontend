import type { PageTravel } from "../../../contexts/PageTravelContext";

/** The world of a page while no travel runs. */
export function neverTravelingPage(): PageTravel {
	return { isTraveling: false, whenStill: async () => {} };
}
