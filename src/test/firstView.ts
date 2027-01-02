import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";

/** The modules that start a page: the app itself, and the two that a company page loads at once. */
const ENTRIES = [
	"src/main.tsx",
	"src/pages/company/CompanyPage.tsx",
	"src/pages/company/tabs/OverviewPanel.tsx",
];

/** A static import or export with a value. An `import type` leaves no trace in the build. */
const VALUE_IMPORT =
	/^(?:import|export)\s+(?!type\b)(?:[^"';]*?\sfrom\s+)?"([^"]+)"/gm;

/** The file of an import in the module `from`, or the name of the package. */
function resolve(path: string, from: string): string {
	if (!/^(\.|@\/)/.test(path)) return path;
	const file = path.startsWith("@/")
		? join("src", path.slice(2))
		: join(dirname(from), path);
	return (
		["", ".ts", ".tsx", "/index.ts", "/index.tsx"]
			.map((end) => file + end)
			.find((name) => existsSync(name) && statSync(name).isFile()) ?? file
	);
}

/**
 * Lists each module and package that the browser loads before a page shows. It follows the static
 * imports, so a module behind `import()` is not in the list.
 *
 * @param entries - The modules to start from. The default is the start of a page.
 */
export function firstViewModules(
	entries: readonly string[] = ENTRIES,
): ReadonlySet<string> {
	const found = new Set<string>(entries);
	// The loop also visits each module that it adds.
	for (const module of found) {
		if (!/^src\/.*\.tsx?$/.test(module)) continue;
		const code = readFileSync(module, "utf8");
		for (const [, path = ""] of code.matchAll(VALUE_IMPORT)) {
			found.add(resolve(path, module));
		}
	}
	return found;
}
