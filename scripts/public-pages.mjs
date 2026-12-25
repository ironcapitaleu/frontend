// The step of `npm run build` after `vite build`: writes the HTML of the app and
// of the public pages.
//
// - `app.html` and `404.html` are copies of the built `index.html`, without the
//   text of a page. `public/_redirects` and the function of the company pages
//   use `app.html`.
// - Each page of the sitemap gets its own file, such as `about.html`, with its
//   title and its text. The home page takes the place of `index.html`.
//
// The step exits with 1 on a failure, so the build fails and Pages keeps the
// last good deployment.

import { readFile, writeFile } from "node:fs/promises";

import { createServer } from "vite";

import { log } from "./gold-files/log.mjs";

const OUTPUT_DIR = "dist";

/** Renders the public pages. Vite loads the module, because it reads TypeScript and `import.meta.glob`. */
async function renderPages(appHtml) {
	const vite = await createServer({
		mode: "production",
		appType: "custom",
		logLevel: "error",
		// Without `watch: null`, Vite watches every file of the project, with all data files.
		server: { middlewareMode: true, hmr: false, ws: false, watch: null },
	});
	try {
		const { publicPages } = await vite.ssrLoadModule(
			"/src/lib/head/server/publicPages.tsx",
		);
		return publicPages(appHtml);
	} finally {
		await vite.close();
	}
}

try {
	const appHtml = await readFile(`${OUTPUT_DIR}/index.html`, "utf8");
	const pages = await renderPages(appHtml);
	const files = [
		["/app", appHtml],
		["/404", appHtml],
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
