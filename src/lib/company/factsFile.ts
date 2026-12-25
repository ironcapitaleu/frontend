/**
 * The number of files that the build splits the filed facts of all companies into. It is a prime,
 * so a pattern in the CIKs does not put many companies into one file.
 */
export const FACTS_FILE_COUNT = 3001;

/** Returns the number of the facts file that holds the company with this CIK, from 0. */
export function factsFileIndex(cik: string): number {
	return Number(cik) % FACTS_FILE_COUNT;
}

/**
 * Returns the path of a facts file in the folder of the gold files, such as `facts/12.json`. The
 * file holds one entry per company, by CIK: the section `provenance` of its company file. A company
 * without the section has no entry.
 */
export function factsFilePath(index: number): string {
	return `facts/${index}.json`;
}
