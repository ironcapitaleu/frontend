import type { PageTravel } from "../../../contexts/PageTravelContext";

/** The world of a page while the mark travels: the travel never ends. */
export function alwaysTravelingPage(): PageTravel {
	return { isTraveling: true, whenStill: () => new Promise<void>(() => {}) };
}
