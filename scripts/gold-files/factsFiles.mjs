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
 * page downloads them only when a reader opens them or saves a chart that names its filings. A
 * company file with facts then holds `provenance_path`, the path of its facts file. Each facts file holds the sections of its
 * companies by CIK. If a section names no value, the step drops it.
 *
 * A section that `parseOrigins` rejects stays in its company file. So the step that writes the sitemap
 * also rejects the file: it logs the company if the sitemap lists it, or fails the build if no file is
 * readable.
 *
 * @param {string} dataDir The folder of the gold files, such as `public/data`.
 * @param {(section: unknown) => Record<string, readonly unknown[]>} parseOrigins The parser of the page. It
 *   returns lists with one entry per value, and throws if the section is malformed.
 * @returns {Promise<{ files: number, companies: number }>} The number of facts files, and the
 *   number of companies in them.
 * @throws {TypeError} If `parseOrigins` is not a function.
 */
export async function writeFactsFiles(dataDir, parseOrigins) {
	// Without this check, `countValues` takes a missing parser for a malformed section.
	if (typeof parseOrigins !== "function") {
		throw new TypeError("parseOrigins is not a function");
	}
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
			const sections = await takeSections(dataDir, path, ciks, parseOrigins);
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
async function takeSections(dataDir, factsFile, ciks, parseOrigins) {
	const sections = {};
	for (const cik of ciks) {
		const path = join(dataDir, "companies", `${cik}.json`);
		const { provenance, ...file } = JSON.parse(await readFile(path, "utf8"));
		if (provenance === undefined) continue;
		const values = countValues(provenance, parseOrigins);
		if (values === undefined) continue;
		if (values > 0) {
			sections[cik] = provenance;
			file.provenance_path = factsFile;
		}
		await writeFile(path, JSON.stringify(file));
	}
	return sections;
}

/** Returns the number of values that the section names, or `undefined` if the parser rejects it. */
function countValues(section, parseOrigins) {
	try {
		return Object.values(parseOrigins(section)).flat().length;
	} catch {
		return undefined;
	}
}
