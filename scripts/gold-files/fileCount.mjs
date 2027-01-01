import { access, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

import { ExcessiveFileCount, MissingPageFile } from "./errors.mjs";

/** The most files that Cloudflare Pages accepts in one deployment. */
export const PAGES_FILE_LIMIT = 20_000;

/**
 * Counts the files of a folder and of all its subfolders.
 *
 * @param {string} dir The folder, such as `dist/`.
 * @returns {Promise<number>} The number of files.
 */
export async function countFiles(dir) {
	const entries = await readdir(dir, { recursive: true, withFileTypes: true });
	return entries.filter((entry) => entry.isFile()).length;
}

/**
 * Checks that a deployment holds no more files than Cloudflare Pages accepts.
 *
 * @param {number} count The number of files of the build output.
 * @throws {ExcessiveFileCount} If the count is above {@link PAGES_FILE_LIMIT}.
 */
export function checkPagesFileLimit(count) {
	if (count > PAGES_FILE_LIMIT) {
		throw new ExcessiveFileCount("The build output", count, PAGES_FILE_LIMIT);
	}
}

/** The files with the HTML of the app: for a route without a file, for a company page, and for an unknown address. */
const APP_PAGES = ["app.html", "app-company.html", "404.html"];

/**
 * Checks that the build output holds every HTML file that an address needs:
 *
 * - `app.html`, which the rules of `public/_redirects` use.
 * - `app-company.html`, which the function of the company pages uses.
 * - `404.html`, which Pages sends with the status 404 for an unknown address.
 * - The file of each page that `sitemap.xml` lists, such as `about.html`.
 *
 * @param {string} dir The folder of the build output.
 * @throws {MissingPageFile} If one of the files is not in the folder.
 */
export async function checkPageFiles(dir) {
	const files = [...APP_PAGES, ...(await publicPageFiles(dir))];
	for (const path of files.map((file) => join(dir, file))) {
		try {
			await access(path);
		} catch {
			throw new MissingPageFile(path);
		}
	}
}

/** Returns the file of each page that `sitemap.xml` lists. */
async function publicPageFiles(dir) {
	const sitemap = await readFile(join(dir, "sitemap.xml"), "utf8");
	return [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, address]) => {
		const { pathname } = new URL(address);
		return pathname === "/" ? "index.html" : `${pathname.slice(1)}.html`;
	});
}
