// The rules of the size test (size.mjs): what a browser loads before a page shows, and the limits for
// it. TESTING.md §7, "Page-speed tests", says how to work with them.

/** The first file of the app, as the manifest names it. */
const APP = "index.html";

/**
 * The pages with a limit, in KB after gzip, for the scripts and styles that load before the page
 * shows. The key is the module of the page, or `null` for the home page, which is in the first file.
 */
export const LIMITS = [
	{ page: "Home", module: null, limitKb: 164 },
	{
		page: "Company",
		module: "src/pages/company/CompanyPage.tsx",
		limitKb: 213,
	},
];

/**
 * The modules that never load with a page. The app imports each one with `import()`. A static import
 * puts its code back into the first file.
 */
export const LATER_MODULES = [
	"src/components/AlphaNote.tsx",
	"src/components/auth/AccountPopup.tsx",
	"src/components/company/ValueFactsSheet.tsx",
	"src/components/feedback/FeedbackPanel.tsx",
	"src/components/ui/chart/rechartsParts.ts",
	"src/components/ui/theme-toggle/theme-menu.tsx",
	"src/components/ui/tooltip/name-tooltip.tsx",
	"src/lib/appAccess/supabaseAppAccessGateway.ts",
	"src/lib/auth/supabaseAuthGateway.ts",
	"src/pages/company/tabs/CapitalStructurePanel.tsx",
	"src/pages/company/tabs/FilingsPanel.tsx",
	"src/pages/company/tabs/FinancialsPanel.tsx",
	"src/pages/company/tabs/SegmentsPanel.tsx",
	"src/pages/company/tabs/ShareholderReturnsPanel.tsx",
];

/**
 * The size under which a built file holds no code of its own, in KB. If a page imports a later module
 * directly, the build moves the code into the page. It keeps a file that only points there, of about 0.1 KB.
 */
const STUB_KB = 0.2;

/**
 * Returns the files that load before the page of `module` shows: the first file of the app, the file
 * of the page, and all that they import.
 *
 * @param {Record<string, { file: string, imports?: string[], css?: string[], isEntry?: boolean }>} manifest
 *   The manifest that Vite writes.
 * @param {string | null} module
 * @returns {string[]}
 * @throws {Error} If the manifest does not name `module`.
 */
export function firstLoadFiles(manifest, module) {
	const files = new Set();
	const visit = (key) => {
		const chunk = manifest[key];
		if (chunk === undefined) {
			throw new Error(`The manifest of the build does not name ${key}.`);
		}
		if (files.has(chunk.file)) return;
		files.add(chunk.file);
		for (const style of chunk.css ?? []) files.add(style);
		for (const imported of chunk.imports ?? []) visit(imported);
	};
	visit(APP);
	if (module !== null) visit(module);
	return [...files];
}

/**
 * Returns one line for each broken rule, or an empty list.
 *
 * @param {Parameters<typeof firstLoadFiles>[0]} manifest
 * @param {(file: string) => number} sizeKb The size of a built file after gzip.
 * @param {typeof LIMITS} limits
 * @param {string[]} laterModules
 * @returns {string[]}
 */
export function firstLoadFailures(manifest, sizeKb, limits, laterModules) {
	const loads = limits.map((limit) => ({
		...limit,
		files: firstLoadFiles(manifest, limit.module),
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
