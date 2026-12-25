import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
	checkNotFoundPage,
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

describe("checkNotFoundPage", () => {
	it("should pass when the build output holds 404.html", async () => {
		const dir = await mkdtemp(join(tmpdir(), "not-found-test-"));
		await writeFile(join(dir, "404.html"), "");

		const expectedResult = undefined;

		const result = await checkNotFoundPage(dir);

		expect(result).toBe(expectedResult);
	});

	it("should fail with the path when the build output has no 404.html", async () => {
		const dir = await mkdtemp(join(tmpdir(), "not-found-test-"));

		const expectedResult = `[MissingNotFoundPage] An unknown address needs a page with the status 404, Reason: '${join(dir, "404.html")} does not exist'`;

		const result = checkNotFoundPage(dir);

		await expect(result).rejects.toThrow(expectedResult);
	});
});
