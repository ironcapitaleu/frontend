// ADR-number gate: no two ADRs share a number, and each title names the number
// of its file. Git merges two branches that each add an ADR with the same
// number without a conflict, because the file names differ. This test catches
// that case in `npm run test:ci`.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const ADR_DIR = "docs/adr";

// The file names of every ADR in docs/adr, sorted.
function adrFileNames() {
	return readdirSync(ADR_DIR)
		.filter((name) => name.endsWith(".md"))
		.sort();
}

// The four-digit number prefix of an ADR file name, or null if it has none.
function fileNumber(fileName) {
	return fileName.match(/^(\d{4})-/)?.[1] ?? null;
}

// The number in the "# ADR NNNN:" title of an ADR file, or null if it has none.
function titleNumber(fileName) {
	const firstLine = readFileSync(join(ADR_DIR, fileName), "utf8").split(
		"\n",
	)[0];
	return firstLine.match(/^# ADR (\d{4}):/)?.[1] ?? null;
}

// The ADR file names whose number prefix another ADR file also carries.
function filesWithSharedNumber() {
	const fileNames = adrFileNames();
	return fileNames.filter((fileName) => {
		const number = fileNumber(fileName);
		return (
			number !== null &&
			fileNames.some(
				(other) => other !== fileName && fileNumber(other) === number,
			)
		);
	});
}

// The ADR file names whose title number differs from the file name prefix.
function filesWithMismatchedTitle() {
	return adrFileNames().filter(
		(fileName) =>
			fileNumber(fileName) === null ||
			titleNumber(fileName) !== fileNumber(fileName),
	);
}

describe("adr numbers", () => {
	it("should find no ADR files that share a number when docs/adr is read", () => {
		const expectedResult = [];

		const result = filesWithSharedNumber();

		expect(result).toEqual(expectedResult);
	});

	it("should find no ADR whose title number differs from its file name prefix when docs/adr is read", () => {
		const expectedResult = [];

		const result = filesWithMismatchedTitle();

		expect(result).toEqual(expectedResult);
	});
});
