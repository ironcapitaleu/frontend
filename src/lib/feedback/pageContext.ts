import type { ResolvedTheme } from "../theme/theme";
import { shareableAddress } from "./address";
import { MAX_ENTRY_LENGTH } from "./report";

/** The facts of the page that a report carries for the team. The panel reads them when it opens. */
export interface PageFacts {
	readonly url: string;
	/** The title of the page, such as "Apple Inc. | Arkadic". */
	readonly title: string;
	/** The page where the visitor began the draft. It differs from `url` after a visit to another page. */
	readonly startUrl: string;
	readonly theme: ResolvedTheme;
	readonly windowWidth: number;
	readonly windowHeight: number;
	readonly language: string;
	readonly browser: string;
	readonly time: Date;
}

/**
 * The context of a report: one labelled value per fact, in the order the issue lists them.
 * "Started on" shows only when the visitor began the draft on another page. Each value is cut to
 * `MAX_ENTRY_LENGTH`, the limit of the function.
 *
 * @param facts - The facts of the page.
 */
export function feedbackContext(facts: PageFacts): Record<string, string> {
	const entries: [string, string][] = [
		["Sent from", facts.url],
		["Title", facts.title],
		...(facts.startUrl === facts.url
			? []
			: [["Started on", facts.startUrl] as [string, string]]),
		["Theme", facts.theme],
		["Window", windowSize(facts.windowWidth, facts.windowHeight)],
		["Language", facts.language],
		["Browser", facts.browser],
		["Time", facts.time.toISOString()],
	];
	return Object.fromEntries(
		entries.map(([label, value]) => [label, value.slice(0, MAX_ENTRY_LENGTH)]),
	);
}

/**
 * The size of a window as a report writes it, such as `1280 × 800`.
 *
 * @param width - The width, in CSS pixels.
 * @param height - The height, in CSS pixels.
 */
export function windowSize(width: number, height: number): string {
	return `${width} × ${height}`;
}

/**
 * The facts of the page in this browser.
 *
 * @param theme - The theme the page shows, from the theme context.
 * @param startUrl - The page where the visitor began the draft.
 */
export function readPageFacts(
	theme: ResolvedTheme,
	startUrl: string,
): PageFacts {
	return {
		url: shareableAddress(window.location.href).href,
		title: document.title,
		startUrl,
		theme,
		windowWidth: window.innerWidth,
		windowHeight: window.innerHeight,
		language: navigator.language,
		browser: navigator.userAgent,
		time: new Date(),
	};
}
