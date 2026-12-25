import { access, readdir } from "node:fs/promises";
import { join } from "node:path";

import { ExcessiveFileCount, MissingNotFoundPage } from "./errors.mjs";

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

/**
 * Checks that the build output holds the page that Pages sends with the status
 * 404 for an unknown address.
 *
 * @param {string} dir The folder of the build output.
 * @throws {MissingNotFoundPage} If `404.html` is not in the folder.
 */
export async function checkNotFoundPage(dir) {
	const path = join(dir, "404.html");
	try {
		await access(path);
	} catch {
		throw new MissingNotFoundPage(path);
	}
}
