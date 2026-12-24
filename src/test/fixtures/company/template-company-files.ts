/**
 * # Company files of a bank and an insurer
 *
 * The company file of JPMorgan Chase and of Travelers, cut to the lines that
 * their statement layout holds, over three fiscal years and four quarters.
 *
 * - Source: the gold release of development,
 *   `releases/2026-12-24-fae0a591-f0b3-4d85-8fa7-b4df648f5a07/gold.tar.gz`.
 * - Read on 2026-12-24. The values are the same as in the release.
 * - The shares and filings are the made-up ones of `minimal-company-file.ts`,
 *   and there are no segments, since no test of a statement reads them.
 */
import jpmorgan from "./0000019617.json?raw";
import travelers from "./0000086312.json?raw";
import { minimalCompanyFile } from "./minimal-company-file";

/** The parsed company file of JPMorgan Chase, which has the template `bank`. */
export const jpmorganCompanyFile: unknown = {
	...minimalCompanyFile(),
	segments: { fiscal_year_ends: [], segments: [] },
	...JSON.parse(jpmorgan),
};

/** The parsed company file of Travelers, which has the template `insurer`. */
export const travelersCompanyFile: unknown = {
	...minimalCompanyFile(),
	segments: { fiscal_year_ends: [], segments: [] },
	...JSON.parse(travelers),
};
