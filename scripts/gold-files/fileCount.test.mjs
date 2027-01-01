import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
	checkPageFiles,
	checkPagesFileLimit,
	countFiles,
} from "./fileCount.mjs";

describe("countFiles", () => {
	it("should count the files of the folder and its subfolders when folders nest", async () => {
		const dir = await mkdtemp(join(tmpdir(), "file-count-test-"));
		await mkdir(join(dir, "data/companies"), { recursive: true });
		await writeFile(join(dir, "index.html"), "");
		await writeFile(join(dir, "data/companies.json"), "");
		await writeFile(join(dir, "data/companies/0000320193.json"), "");

		const expectedResult = 3;

		const result = await countFiles(dir);

		expect(result).toBe(expectedResult);
	});
});

describe("checkPagesFileLimit", () => {
	it("should pass when the count equals the limit of Pages", () => {
		const count = 20_000;

		const expectedResult = "passed";

		const result = (() => {
			checkPagesFileLimit(count);
			return "passed";
		})();

		expect(result).toBe(expectedResult);
	});

	it("should fail with the count and the limit when the count is above the limit of Pages", () => {
		const count = 20_001;

		const expectedResult =
			"[ExcessiveFileCount] The deployment holds more files than Cloudflare Pages accepts, Reason: 'The build output holds 20001 files, the limit is 20000'";

		const result = (() => {
			try {
				checkPagesFileLimit(count);
				return "passed";
			} catch (error) {
				return error.message;
			}
		})();

		expect(result).toBe(expectedResult);
	});
});

describe("checkPageFiles", () => {
	const PAGES = [
		"app.html",
		"app-company.html",
		"404.html",
		"index.html",
		"about.html",
	];

	/** Writes a build output with a sitemap of two pages, without the file `missing`. */
	async function outputWithout(missing) {
		const dir = await mkdtemp(join(tmpdir(), "page-files-test-"));
		await writeFile(
			join(dir, "sitemap.xml"),
			"<loc>https://arkadic.com/</loc><loc>https://arkadic.com/about</loc>",
		);
		for (const page of PAGES.filter((file) => file !== missing)) {
			await writeFile(join(dir, page), "");
		}
		return dir;
	}

	it("should pass when the build output holds every file", async () => {
		const dir = await outputWithout(null);

		const expectedResult = undefined;

		const result = await checkPageFiles(dir);

		expect(result).toBe(expectedResult);
	});

	it.each(PAGES)(
		"should fail with the path when the build output has no %s",
		async (missing) => {
			const dir = await outputWithout(missing);

			const expectedResult = `[MissingPageFile] An address has no HTML file, Reason: '${join(dir, missing)} does not exist'`;

			const result = checkPageFiles(dir);

			await expect(result).rejects.toThrow(expectedResult);
		},
	);
});
