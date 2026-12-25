import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
	checkAppPages,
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

describe("checkAppPages", () => {
	it("should pass when the build output holds both files", async () => {
		const dir = await mkdtemp(join(tmpdir(), "app-pages-test-"));
		await writeFile(join(dir, "app.html"), "");
		await writeFile(join(dir, "404.html"), "");

		const expectedResult = undefined;

		const result = await checkAppPages(dir);

		expect(result).toBe(expectedResult);
	});

	it.each([
		{ missing: "404.html", present: "app.html" },
		{ missing: "app.html", present: "404.html" },
	])(
		"should fail with the path when the build output has no $missing",
		async ({ missing, present }) => {
			const dir = await mkdtemp(join(tmpdir(), "app-pages-test-"));
			await writeFile(join(dir, present), "");

			const expectedResult = `[MissingAppPage] An address without a file of its own needs the HTML of the app, Reason: '${join(dir, missing)} does not exist'`;

			const result = checkAppPages(dir);

			await expect(result).rejects.toThrow(expectedResult);
		},
	);
});
