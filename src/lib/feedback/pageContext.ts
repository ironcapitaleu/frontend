import type { ResolvedTheme } from "../theme/theme";
import { MAX_ENTRY_LENGTH } from "./report";

/** The facts of the page that a report carries. The panel reads them when it opens. */
export interface PageFacts {
	readonly url: string;
	readonly host: string;
	readonly theme: ResolvedTheme;
	readonly windowWidth: number;
	readonly windowHeight: number;
	readonly language: string;
	readonly browser: string;
	readonly time: Date;
}

/** The hosts of the production site. Every other host counts as development. */
const PRODUCTION_HOSTS = ["arkadic.com", "www.arkadic.com"];

/**
 * The context of a report: one labelled value per fact, in the order the panel lists them under
 * "Also sent". Each value is cut to `MAX_ENTRY_LENGTH`, the limit of the function.
 *
 * @param facts - The facts of the page.
 */
export function feedbackContext(facts: PageFacts): Record<string, string> {
	const entries: [string, string][] = [
		["Page", facts.url],
		[
			"Environment",
			PRODUCTION_HOSTS.includes(facts.host) ? "production" : "development",
		],
		["Theme", facts.theme],
		["Window", `${facts.windowWidth} × ${facts.windowHeight}`],
		["Language", facts.language],
		["Browser", facts.browser],
		["Time", facts.time.toISOString()],
	];
	return Object.fromEntries(
		entries.map(([label, value]) => [label, value.slice(0, MAX_ENTRY_LENGTH)]),
	);
}

/**
 * The facts of the page in this browser.
 *
 * @param theme - The theme the page shows, from the theme context.
 */
export function readPageFacts(theme: ResolvedTheme): PageFacts {
	return {
		url: window.location.href,
		host: window.location.host,
		theme,
		windowWidth: window.innerWidth,
		windowHeight: window.innerHeight,
		language: navigator.language,
		browser: navigator.userAgent,
		time: new Date(),
	};
}
