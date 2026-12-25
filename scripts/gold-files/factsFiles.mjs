import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * The most facts files that a build writes. Cloudflare Pages accepts 20,000 files, and the company
 * files take most of them.
 */
const FACTS_FILES = 2000;

/** The number of facts files that the step builds at the same time. */
const PARALLEL_FILES = 16;

/**
 * Moves the filed facts, the section `provenance` of each company file, into the facts files, so a
 * page downloads them only when a reader opens them. A company file with facts then holds
 * `provenance_path`, the path of its facts file. Each facts file holds the sections of its
 * companies by CIK. If a section names no value, the step drops it. A malformed section stays in its
 * company file, so the page rejects that company and the build goes on.
 *
 * @param {string} dataDir The folder of the gold files, such as `public/data`.
 * @returns {Promise<{ files: number, companies: number }>} The number of facts files, and the
 *   number of companies in them.
 */
export async function writeFactsFiles(dataDir) {
	const names = await readdir(join(dataDir, "companies"));
	const groups = Map.groupBy(
		names.map((name) => name.replace(".json", "")),
		factsPath,
	).entries();
	await mkdir(join(dataDir, "facts"), { recursive: true });

	const written = { files: 0, companies: 0 };
	// The workers share one iterator, so each group goes to one worker.
	const work = async () => {
		for (const [path, ciks] of groups) {
			const sections = await takeSections(dataDir, path, ciks);
			const companies = Object.keys(sections).length;
			if (companies === 0) continue;
			await writeFile(join(dataDir, path), JSON.stringify(sections));
			written.files += 1;
			written.companies += companies;
		}
	};
	await Promise.all(Array.from({ length: PARALLEL_FILES }, work));
	return written;
}

/** Returns the path of the facts file of a company, such as `facts/147.json`. */
export function factsPath(cik) {
	return `facts/${Number(cik) % FACTS_FILES}.json`;
}

/** Takes `provenance` out of the files of the companies, and returns the sections with a value by CIK. */
async function takeSections(dataDir, factsFile, ciks) {
	const sections = {};
	for (const cik of ciks) {
		const path = join(dataDir, "companies", `${cik}.json`);
		const { provenance, ...file } = JSON.parse(await readFile(path, "utf8"));
		if (!Array.isArray(provenance?.values)) continue;
		if (provenance.values.length > 0) {
			sections[cik] = provenance;
			file.provenance_path = factsFile;
		}
		await writeFile(path, JSON.stringify(file));
	}
	return sections;
}
