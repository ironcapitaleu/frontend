// The early script of a company page uses this module, so it imports nothing.

/** The path under which the site serves the gold files. */
export const GOLD_FILES_URL = "/data";

/** The path of the file with the rows of the statements under {@link GOLD_FILES_URL}. */
export const LAYOUTS_FILE = "layouts.json";

/** Returns the path of the file of one company under {@link GOLD_FILES_URL}, such as `companies/0000320193.json`. */
export function companyFilePath(cik: string): string {
	return `companies/${cik}.json`;
}
