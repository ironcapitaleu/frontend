import { InvalidCompanySitemap } from "./errors.mjs";

/**
 * Finds the pages of each company. A company whose file fails gets no entry, and the log names it.
 * It reads one file at a time, so it never holds the data of all companies in memory.
 *
 * @template T
 * @param {readonly string[]} ciks
 * @param {(cik: string) => Promise<T[]>} readTabs Reads the file of a company and returns its pages.
 * @param {(level: string, event: string, message: string, context: object) => void} log Writes one log event.
 * @returns {Promise<Map<string, T[]>>}
 * @throws {InvalidCompanySitemap} If every file fails, because then the step itself is broken.
 */
export async function tabsByCik(ciks, readTabs, log) {
	const tabs = new Map();
	for (const cik of ciks) {
		try {
			tabs.set(cik, await readTabs(cik));
		} catch (error) {
			log(
				"warn",
				"company_file_unreadable",
				"The sitemap lists a company at Overview alone",
				{ cik, error: error instanceof Error ? error.message : `${error}` },
			);
		}
	}
	if (ciks.length > 0 && tabs.size === 0) {
		throw new InvalidCompanySitemap("no company file is readable");
	}
	return tabs;
}
