// The early script of a company page uses this module, so it imports nothing.

/** The path under which the site serves the gold files. */
export const GOLD_FILES_URL = "/data";

/** Returns the path of the file of one company under {@link GOLD_FILES_URL}, such as `companies/0000320193.json`. */
export function companyFilePath(cik: string): string {
	return `companies/${cik}.json`;
}
