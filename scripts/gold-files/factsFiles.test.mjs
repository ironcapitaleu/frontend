import { mkdir, mkdtemp, readdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
	FACTS_FILE_COUNT,
	factsFileIndex,
	factsFilePath,
} from "../../src/lib/company/factsFile.ts";
import { splitFacts } from "./factsFiles.mjs";

const SNOWFLAKE = "0001640147";
/** A CIK whose facts share the file of Snowflake. */
const NEIGHBOR = String(1640147 + FACTS_FILE_COUNT).padStart(10, "0");
const WITHOUT_FACTS = "0000320193";

/** Splits three small company files in a new folder, and returns the folder and the counts. */
async function split() {
	const dir = await mkdtemp(join(tmpdir(), "facts-files-test-"));
	await mkdir(join(dir, "companies"));
	const files = {
		[SNOWFLAKE]: { schema_version: 4, provenance: { values: [1] } },
		[NEIGHBOR]: { schema_version: 4, provenance: { values: [2] } },
		[WITHOUT_FACTS]: { schema_version: 4 },
	};
	for (const [cik, file] of Object.entries(files)) {
		await writeFile(
			join(dir, "companies", `${cik}.json`),
			JSON.stringify(file),
		);
	}
	return { dir, counts: await splitFacts(dir) };
}

const readJson = async (...path) =>
	JSON.parse(await readFile(join(...path), "utf8"));

describe("splitFacts", () => {
	it("should hold the facts of both companies when they share a file", async () => {
		const { dir } = await split();

		const expectedResult = {
			[SNOWFLAKE]: { values: [1] },
			[NEIGHBOR]: { values: [2] },
		};

		const result = await readJson(
			dir,
			factsFilePath(factsFileIndex(SNOWFLAKE)),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should take the facts out of the company file when the file holds them", async () => {
		const { dir } = await split();

		const expectedResult = { schema_version: 4 };

		const result = await readJson(dir, "companies", `${SNOWFLAKE}.json`);

		expect(result).toEqual(expectedResult);
	});

	it("should write a file without an entry when its company has no facts", async () => {
		const { dir } = await split();

		const expectedResult = {};

		const result = await readJson(
			dir,
			factsFilePath(factsFileIndex(WITHOUT_FACTS)),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should count the files and the companies with facts when it ends", async () => {
		const { counts } = await split();

		const expectedResult = { files: FACTS_FILE_COUNT, companies: 2 };

		const result = counts;

		expect(result).toEqual(expectedResult);
	});

	it("should write one file for each index when most have no company", async () => {
		const { dir } = await split();

		const expectedResult = FACTS_FILE_COUNT;

		const result = (await readdir(join(dir, "facts"))).length;

		expect(result).toBe(expectedResult);
	});
});
