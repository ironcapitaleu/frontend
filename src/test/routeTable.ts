import { readFileSync } from "node:fs";

import { API_KEYS_PATH, PROFILE_PATH, USAGE_PATH } from "../lib/account/paths";

/** One route of `src/App.tsx`: its path, and the outermost component of its element. */
export interface AppRoute {
	readonly path: string;
	readonly element: string;
}

/** The path constants that `src/App.tsx` uses, by name. */
const PATH_CONSTANTS: Readonly<Record<string, string>> = {
	API_KEYS_PATH,
	USAGE_PATH,
	PROFILE_PATH,
};

/** A route of `src/App.tsx` has a form that `appRoutes` cannot read. */
class UnreadableRoute extends Error {
	constructor(read: number, declared: number) {
		super(
			`[UnreadableRoute] src/App.tsx has a route in an unknown form, Reason: 'read ${read} of ${declared} routes'`,
		);
		this.name = "UnreadableRoute";
	}
}

/**
 * Reads every route of `src/App.tsx` that has a path, without the catch-all
 * route. A constant that `PATH_CONSTANTS` lacks stays in the list as its name,
 * so a test that compares the paths fails and names it.
 *
 * @param source - The text of `src/App.tsx`. A test can give another one.
 * @throws UnreadableRoute when a route has a path but not the form
 *   `<Route path="…" element={<…` or `<Route path={CONSTANT} element={<…`.
 */
export function appRoutes(
	source = readFileSync("src/App.tsx", "utf8"),
): AppRoute[] {
	const matches = [
		...source.matchAll(
			/<Route\s+path=(?:"([^"]+)"|\{(\w+)\})\s+element=\{\s*<(\w+)/g,
		),
	];
	const declared = source.match(/\bpath=/g)?.length ?? 0;
	if (matches.length !== declared) {
		throw new UnreadableRoute(matches.length, declared);
	}

	return matches
		.map(([, path, name, element]) => ({
			path: path ?? PATH_CONSTANTS[name] ?? `{${name}}`,
			element,
		}))
		.filter(({ path }) => path !== "*");
}
