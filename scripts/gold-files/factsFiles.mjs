import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import {
	FACTS_FILE_COUNT,
	factsFileIndex,
	factsFilePath,
} from "../../src/lib/company/factsFile.ts";

/** The number of facts files that the step builds at the same time. */
const PARALLEL_FILES = 16;

/**
 * Moves the section `provenance` of each company file into the facts files, so a page loads the
 * facts only when a reader asks for them. It writes every facts file, also one without a company, so
 * a missing file always means a failure.
 *
 * @param {string} dataDir The folder of the gold files, such as `public/data`.
 * @returns {Promise<{ files: number, companies: number }>} The number of facts files, and the
 *   number of companies with facts.
 */
export async function splitFacts(dataDir) {
	const companies = Array.from({ length: FACTS_FILE_COUNT }, () => []);
	for (const name of await readdir(join(dataDir, "companies"))) {
		const cik = name.replace(".json", "");
		companies[factsFileIndex(cik)].push(cik);
	}
	await mkdir(join(dataDir, dirname(factsFilePath(0))), { recursive: true });

	let next = 0;
	let withFacts = 0;
	const work = async () => {
		while (next < FACTS_FILE_COUNT) {
			const index = next;
			next += 1;
			const facts = await takeFacts(dataDir, companies[index]);
			withFacts += Object.keys(facts).length;
			await writeFile(
				join(dataDir, factsFilePath(index)),
				JSON.stringify(facts),
			);
		}
	};
	await Promise.all(Array.from({ length: PARALLEL_FILES }, work));
	return { files: FACTS_FILE_COUNT, companies: withFacts };
}

/** Removes `provenance` from the files of the companies, and returns it by CIK. */
async function takeFacts(dataDir, ciks) {
	const facts = {};
	for (const cik of ciks) {
		const path = join(dataDir, "companies", `${cik}.json`);
		const { provenance, ...file } = JSON.parse(await readFile(path, "utf8"));
		if (provenance === undefined) continue;
		facts[cik] = provenance;
		await writeFile(path, JSON.stringify(file));
	}
	return facts;
}
