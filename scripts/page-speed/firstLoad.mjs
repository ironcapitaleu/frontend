// The rules of the size test (size.mjs): what a browser loads before a page shows, and the limits for
// it. TESTING.md §7, "Page-speed tests", says how to work with them.

import { MissingModuleCode } from "../pagePreloads.mjs";

/** The first file of the app, as the manifest names it. */
const APP = "index.html";

/**
 * The pages with a limit, in KB after gzip, for the scripts and styles that load before the page
 * shows. `modules` names what loads next to the first file of the app. The home page is in that file.
 */
export const LIMITS = [
	{ page: "Home", modules: [], limitKb: 164 },
	{
		page: "Company",
		modules: ["src/pages/company/CompanyPage.tsx", "src/companyAhead.ts"],
		limitKb: 213,
	},
];

/**
 * The size under which a built file holds no code of its own, in KB. If a page imports a later module
 * directly, the build moves the code into the page. It keeps a file that only points there, of about
 * 0.1 KB. A module of less than 0.15 KB cannot be in the list.
 */
const STUB_KB = 0.15;

/**
 * Returns the files that load before a page shows: the first file of the app, the files of `modules`,
 * and all that they import.
 *
 * @param {Record<string, { file: string, imports?: string[], css?: string[], isEntry?: boolean }>} manifest
 *   The manifest that Vite writes.
 * @param {string[]} modules
 * @returns {string[]}
 * @throws {MissingModuleCode} If the manifest does not name a module.
 */
export function firstLoadFiles(manifest, modules) {
	const files = new Set();
	const visit = (key) => {
		const chunk = manifest[key];
		if (chunk === undefined) {
			throw new MissingModuleCode(key);
		}
		if (files.has(chunk.file)) return;
		files.add(chunk.file);
		for (const style of chunk.css ?? []) files.add(style);
		for (const imported of chunk.imports ?? []) visit(imported);
	};
	visit(APP);
	modules.forEach(visit);
	return [...files];
}

/**
 * Returns one line for each broken rule, or an empty list.
 *
 * @param {Parameters<typeof firstLoadFiles>[0]} manifest
 * @param {(file: string) => number} sizeKb The size of a built file after gzip.
 * @param {typeof LIMITS} limits
 * @param {string[]} laterModules The modules that never load with a page. The app imports each one with
 *   `import()`.
 * @returns {string[]}
 */
export function firstLoadFailures(manifest, sizeKb, limits, laterModules) {
	const loads = limits.map((limit) => ({
		...limit,
		files: firstLoadFiles(manifest, limit.modules),
	}));
	const early = laterModules
		.filter((module) => {
			// Without a file of its own, the code of the module is in the file that imports it.
			const file = manifest[module]?.file;
			return (
				file === undefined ||
				sizeKb(file) < STUB_KB ||
				loads.some(({ files }) => files.includes(file))
			);
		})
		.map(
			(module) =>
				`${module} loads with the page. Import it with \`import()\`, as src/lib/auth/supabaseOnDemand.ts does.`,
		);
	const large = loads
		.map((load) => ({ ...load, kb: totalKb(load.files, sizeKb) }))
		.filter(({ kb, limitKb }) => kb > limitKb)
		.map(
			({ page, kb, limitKb }) =>
				`${page} loads ${kb.toFixed(1)} KB before it shows. The limit is ${limitKb} KB.`,
		);
	return [...early, ...large];
}

/**
 * Returns the size of `files` together.
 *
 * @param {string[]} files
 * @param {(file: string) => number} sizeKb
 * @returns {number}
 */
export function totalKb(files, sizeKb) {
	return files.reduce((sum, file) => sum + sizeKb(file), 0);
}
