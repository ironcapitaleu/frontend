import { act } from "@testing-library/react";
import { onTestFinished } from "vitest";

import { PHONE_QUERY } from "@/hooks/usePhone";

/** A screen whose width a test sets. */
export interface TurnableScreen {
	/** Makes the screen narrower than 768 px. */
	turnNarrow: () => void;
	/** Makes the screen 768 px wide or more. */
	turnWide: () => void;
}

/**
 * Stands in for the width of the screen until the test ends, so a test can
 * turn the phone. Only `PHONE_QUERY` reads the width.
 */
export function startOnAScreen(start: "narrow" | "wide"): TurnableScreen {
	const stubMatchMedia = window.matchMedia;
	const listeners = new Set<(event: Event) => void>();
	let narrow = start === "narrow";
	window.matchMedia = (query: string) =>
		({
			...stubMatchMedia(query),
			matches: narrow && query === PHONE_QUERY,
			addEventListener: (_type: string, listener: (event: Event) => void) =>
				listeners.add(listener),
			removeEventListener: (_type: string, listener: (event: Event) => void) =>
				listeners.delete(listener),
		}) as unknown as MediaQueryList;
	onTestFinished(() => {
		window.matchMedia = stubMatchMedia;
	});
	const turn = (next: boolean) =>
		act(() => {
			narrow = next;
			for (const listener of [...listeners]) listener(new Event("change"));
		});
	return { turnNarrow: () => turn(true), turnWide: () => turn(false) };
}
