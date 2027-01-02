// The step of `npm run build` after `vite build`: writes the HTML of the app and
// of the public pages.
//
// - `app.html` and `404.html` are copies of the built `index.html`, without the
//   text of a page. `public/_redirects` uses `app.html`.
// - `app-company.html` is `app.html` with links to the code of the company page,
//   and with the script that requests the company file before the app starts.
//   The function of the company pages uses it.
// - Each page of the sitemap gets its own file, such as `about.html`, with its
//   title and its text. The home page takes the place of `index.html`. The page
//   `/companies` gets its companies from the file that `fetch.mjs` wrote.
//
// The step also moves the manifest of the build out of the output, because no visitor needs it.
//
// The step exits with 1 on a failure, so the build fails and Pages keeps the
// last good deployment.

import { mkdir, readFile, rename, rmdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import { withAppModules } from "./appModules.mjs";
import { LISTED_FILE } from "./gold-files/listedFile.mjs";
import { log } from "./gold-files/log.mjs";
import { withEarlyScript, withPagePreloads } from "./pagePreloads.mjs";

const OUTPUT_DIR = "dist";

/** The place of the manifest after this step. Git ignores the folder. */
const MANIFEST_FILE = "reports/build-manifest.json";

/** The module of the company page, as the manifest of the build names it. */
const COMPANY_PAGE = "src/pages/company/CompanyPage.tsx";

/** The entry that requests the company file early. */
const COMPANY_AHEAD = "src/companyAhead.ts";

try {
	const appHtml = await readFile(`${OUTPUT_DIR}/index.html`, "utf8");
	await mkdir(dirname(MANIFEST_FILE), { recursive: true });
	await rename(`${OUTPUT_DIR}/.vite/manifest.json`, MANIFEST_FILE);
	await rmdir(`${OUTPUT_DIR}/.vite`);
	const manifest = JSON.parse(await readFile(MANIFEST_FILE, "utf8"));
	const listed = JSON.parse(
		await readFile(`${OUTPUT_DIR}/data/${LISTED_FILE}`, "utf8"),
	);
	const pages = await withAppModules(
		[
			"/src/lib/head/server/publicPages.tsx",
			"/src/lib/company/fileCompanySource.ts",
		],
		({ publicPages }, { parseCompanyListings }) =>
			publicPages(appHtml, parseCompanyListings(listed)),
	);
	const files = [
		["/app", appHtml],
		["/404", appHtml],
		[
			"/app-company",
			withEarlyScript(
				withPagePreloads(appHtml, manifest, COMPANY_PAGE),
				manifest,
				COMPANY_AHEAD,
			),
		],
		...pages.map(({ path, html }) => [path === "/" ? "/index" : path, html]),
	];
	await Promise.all(
		files.map(([path, html]) => writeFile(`${OUTPUT_DIR}${path}.html`, html)),
	);
	log("info", "public_pages_written", "Wrote the HTML of the public pages", {
		output: OUTPUT_DIR,
		pages: pages.length,
	});
} catch (error) {
	log(
		"error",
		"public_pages_failed",
		"Failed to write the HTML of the public pages",
		{ error: error instanceof Error ? error.message : `${error}` },
	);
	process.exitCode = 1;
}
