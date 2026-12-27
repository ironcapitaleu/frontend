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

/** A company whose section names only the facts of segments. */
const ONLY_SEGMENTS = "0000000200";

/** Returns the lists of a section, and throws if `facts` is not a list. It stands in for the parser of the page. */
function parseOrigins({ values, segments = [], facts }) {
	if (!Array.isArray(facts)) throw new TypeError("facts is no list");
	return { values, segments };
}

/** Runs the step on six small company files in a new folder, and returns the folder and the counts. */
async function run() {
	const dir = await mkdtemp(join(tmpdir(), "facts-files-test-"));
	await mkdir(join(dir, "companies"));
	const files = {
		[SNOWFLAKE]: { schema_version: 4, provenance: { values: [1], facts: [] } },
		[NEIGHBOR]: { schema_version: 4, provenance: { values: [2], facts: [] } },
		[WITHOUT_VALUES]: {
			schema_version: 4,
			provenance: { values: [], facts: [] },
		},
		[ONLY_SEGMENTS]: {
			schema_version: 4,
			provenance: { values: [], segments: [4], facts: [] },
		},
		[WITHOUT_SECTION]: { schema_version: 4 },
		[MALFORMED]: { schema_version: 4, provenance: { values: [3] } },
	};
	for (const [cik, file] of Object.entries(files)) {
		await writeFile(
			join(dir, "companies", `${cik}.json`),
			JSON.stringify(file),
		);
	}
	return { dir, counts: await writeFactsFiles(dir, parseOrigins) };
}

const readJson = async (...path) =>
	JSON.parse(await readFile(join(...path), "utf8"));

describe("writeFactsFiles", () => {
	it("should hold the facts of both companies when they share a file", async () => {
		const { dir } = await run();

		const expectedResult = {
			[SNOWFLAKE]: { values: [1], facts: [] },
			[NEIGHBOR]: { values: [2], facts: [] },
		};

		const result = await readJson(dir, "facts", "147.json");

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["name the facts file", "has facts", SNOWFLAKE, "facts/147.json"],
		[
			"name the facts file",
			"has only facts of segments",
			ONLY_SEGMENTS,
			"facts/200.json",
		],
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

	it("should leave the company file as it is when the parser rejects its section", async () => {
		const { dir } = await run();

		const expectedResult = {
			schema_version: 4,
			provenance: { values: [3] },
		};

		const result = await readJson(dir, "companies", `${MALFORMED}.json`);

		expect(result).toEqual(expectedResult);
	});

	it("should write no file when none of its companies has facts", async () => {
		const { dir } = await run();

		const expectedResult = ["147.json", "200.json"];

		const result = (await readdir(join(dir, "facts"))).sort();

		expect(result).toEqual(expectedResult);
	});

	it("should throw when the parser is missing", async () => {
		const expectedResult = new TypeError("parseOrigins is not a function");

		const result = writeFactsFiles("no-folder", undefined);

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should count the files and the companies in them when it ends", async () => {
		const expectedResult = { files: 2, companies: 3 };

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
