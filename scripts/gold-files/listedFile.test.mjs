import { describe, expect, it } from "vitest";

import { LISTED_COMPANIES_FILE } from "../../src/lib/company/fileCompanySource";
import { buildListedFile, LISTED_FILE } from "./listedFile.mjs";

describe("buildListedFile", () => {
	it("should keep the ticker of the address of each active company when the files hold others", () => {
		const companies = {
			schema_version: 2,
			columns: {
				cik: ["1", "2", "3"],
				name: ["Gone Corp", "Alphabet Inc.", "No Ticker LP"],
				tickers: [["GONE"], ["GOOGL", "GOOG"], []],
			},
		};
		const screener = {
			schema_version: 4,
			columns: {
				cik: ["3", "2", "1"],
				active: [true, true, false],
				latest_filed: ["2026-10-30", "2026-10-30", "2026-10-30"],
			},
		};

		const expectedResult = {
			schema_version: 2,
			columns: { cik: ["2"], name: ["Alphabet Inc."], tickers: [["GOOGL"]] },
		};

		const result = buildListedFile(companies, screener);

		expect(result).toEqual(expectedResult);
	});
});

describe("LISTED_FILE", () => {
	it("should be the file that the app asks for when the build writes it", () => {
		const expectedResult = LISTED_COMPANIES_FILE;

		const result = LISTED_FILE;

		expect(result).toBe(expectedResult);
	});
});
