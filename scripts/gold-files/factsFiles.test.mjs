import { mkdir, mkdtemp, readdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { factsPath, writeFactsFiles } from "./factsFiles.mjs";

const SNOWFLAKE = "0001640147";
/** A CIK whose facts share the file of Snowflake. */
const NEIGHBOR = "0000000147";
const WITHOUT_VALUES = "0000320193";
const WITHOUT_SECTION = "0000789019";
const MALFORMED = "0001018724";

/** Runs the step on five small company files in a new folder, and returns the folder and the counts. */
async function run() {
	const dir = await mkdtemp(join(tmpdir(), "facts-files-test-"));
	await mkdir(join(dir, "companies"));
	const files = {
		[SNOWFLAKE]: { schema_version: 4, provenance: { values: [1] } },
		[NEIGHBOR]: { schema_version: 4, provenance: { values: [2] } },
		[WITHOUT_VALUES]: { schema_version: 4, provenance: { values: [] } },
		[WITHOUT_SECTION]: { schema_version: 4 },
		[MALFORMED]: { schema_version: 4, provenance: null },
	};
	for (const [cik, file] of Object.entries(files)) {
		await writeFile(
			join(dir, "companies", `${cik}.json`),
			JSON.stringify(file),
		);
	}
	return { dir, counts: await writeFactsFiles(dir) };
}

const readJson = async (...path) =>
	JSON.parse(await readFile(join(...path), "utf8"));

describe("writeFactsFiles", () => {
	it("should hold the facts of both companies when they share a file", async () => {
		const { dir } = await run();

		const expectedResult = {
			[SNOWFLAKE]: { values: [1] },
			[NEIGHBOR]: { values: [2] },
		};

		const result = await readJson(dir, "facts", "147.json");

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["name the facts file", "has facts", SNOWFLAKE, "facts/147.json"],
		["name no facts file", "names no value", WITHOUT_VALUES, undefined],
		["name no facts file", "has no section", WITHOUT_SECTION, undefined],
	])(
		"should %s in place of the section when the company %s",
		async (_, __, cik, path) => {
			const { dir } = await run();

			const expectedResult = { schema_version: 4, provenance_path: path };

			const result = await readJson(dir, "companies", `${cik}.json`);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should leave the company file as it is when its section is malformed", async () => {
		const { dir } = await run();

		const expectedResult = { schema_version: 4, provenance: null };

		const result = await readJson(dir, "companies", `${MALFORMED}.json`);

		expect(result).toEqual(expectedResult);
	});

	it("should write no file when none of its companies has facts", async () => {
		const { dir } = await run();

		const expectedResult = ["147.json"];

		const result = await readdir(join(dir, "facts"));

		expect(result).toEqual(expectedResult);
	});

	it("should count the files and the companies in them when it ends", async () => {
		const expectedResult = { files: 1, companies: 2 };

		const result = (await run()).counts;

		expect(result).toEqual(expectedResult);
	});
});

describe("factsPath", () => {
	it("should name the file by the CIK modulo 2,000 when the CIK is larger", () => {
		const expectedResult = "facts/147.json";

		const result = factsPath(SNOWFLAKE);

		expect(result).toBe(expectedResult);
	});
});
