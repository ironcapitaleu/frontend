import { readFileSync } from "node:fs";

import { PROFILE_PATH } from "../lib/account/paths";

/** One route of `src/App.tsx`: its path, and the component that it shows. */
export interface AppRoute {
	readonly path: string;
	readonly element: string;
}

/** The path constants that `src/App.tsx` uses, by name. */
const PATH_CONSTANTS: Readonly<Record<string, string>> = { PROFILE_PATH };

/**
 * Reads every route of `src/App.tsx` that has a path, without the catch-all
 * route. A constant that `PATH_CONSTANTS` lacks stays in the list as its name,
 * so a test that compares the paths fails and names it.
 */
export function appRoutes(): AppRoute[] {
	const source = readFileSync("src/App.tsx", "utf8");
	return [
		...source.matchAll(
			/<Route\s+path=(?:"([^"]+)"|\{(\w+)\})\s+element=\{\s*<(\w+)/g,
		),
	]
		.map(([, path, name, element]) => ({
			path: path ?? PATH_CONSTANTS[name] ?? `{${name}}`,
			element,
		}))
		.filter(({ path }) => path !== "*");
}
