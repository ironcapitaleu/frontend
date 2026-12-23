import { createContext, useContext } from "react";

/** What a page knows about the travel between the home page and the screener. */
export interface PageTravel {
	/** Whether the travel runs now. */
	readonly isTraveling: boolean;
	/**
	 * Resolves when no travel runs, at once if none does. Work that blocks the
	 * page waits for it, so it takes no frame of the travel.
	 */
	readonly whenStill: () => Promise<void>;
}

const NO_TRAVEL: PageTravel = {
	isTraveling: false,
	whenStill: () => Promise.resolve(),
};

/** Carries the {@link PageTravel} of the frame around the page. Without a frame, no travel runs. */
export const PageTravelContext = createContext<PageTravel>(NO_TRAVEL);

/** Returns the {@link PageTravel} of the nearest frame. */
export function usePageTravel(): PageTravel {
	return useContext(PageTravelContext);
}
