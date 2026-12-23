import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "@/lib/company/parseCompanyFile";
import { goldCompanyFiles } from "@/test/fixtures/company/gold-company-files";
import {
	asOfLine,
	identityLine,
	phoneIdentityLine,
	phoneNameSize,
} from "./CompanyMasthead";

const apple = parseCompanyFile(goldCompanyFiles.AAPL).company;
const alphabet = parseCompanyFile(goldCompanyFiles.GOOGL).company;

describe("identityLine", () => {
	it("should name the ticker, CIK, SIC code, currency and year end month when the company has one ticker", () => {
		const expectedResult =
			"AAPL · CIK 0000320193 · SIC 3571 · USD · Fiscal year ends in September";

		const result = identityLine(apple);

		expect(result).toBe(expectedResult);
	});

	it("should list every ticker, the main ticker first, when the company has more than one ticker", () => {
		const expectedResult =
			"GOOGL, GOOG, GOOGN, GOOGM · CIK 0001652044 · SIC 7370 · USD · Fiscal year ends in December";

		const result = identityLine(alphabet);

		expect(result).toBe(expectedResult);
	});

	it("should leave out the SIC code and the year end month when the file has neither", () => {
		const company = { ...apple, sic: null, fiscalYearEndMonth: null };

		const expectedResult = "AAPL · CIK 0000320193 · USD";

		const result = identityLine(company);

		expect(result).toBe(expectedResult);
	});

	it("should start with the CIK when the company has no ticker", () => {
		const company = { ...apple, tickers: [] };

		const expectedResult =
			"CIK 0000320193 · SIC 3571 · USD · Fiscal year ends in September";

		const result = identityLine(company);

		expect(result).toBe(expectedResult);
	});
});

describe("industry label", () => {
	it.each([
		["bank", "AAPL · Bank · USD"],
		["insurer", "AAPL · Insurer · USD"],
		["broker_dealer", "AAPL · Broker-dealer · USD"],
		["real_estate", "AAPL · Real estate · USD"],
		["industrial", "AAPL · USD"],
		[null, "AAPL · USD"],
	] as const)(
		"should build the phone line for the template %s as %s when the company has one ticker",
		(template, expectedResult) => {
			const company = { ...apple, template };

			const result = phoneIdentityLine(company);

			expect(result).toBe(expectedResult);
		},
	);

	it("should follow the list of tickers when the template of the company is insurer", () => {
		const company = {
			...apple,
			tickers: ["BRK-B", "BRK-A"],
			template: "insurer" as const,
		};

		const expectedResult =
			"BRK-B, BRK-A · Insurer · CIK 0000320193 · SIC 3571 · USD · Fiscal year ends in September";

		const result = identityLine(company);

		expect(result).toBe(expectedResult);
	});
});

describe("phoneIdentityLine", () => {
	it("should name the first ticker and the currency when the company has more than one ticker", () => {
		const expectedResult = "GOOGL · USD";

		const result = phoneIdentityLine(alphabet);

		expect(result).toBe(expectedResult);
	});
});

describe("asOfLine", () => {
	it("should date the data and name SEC filings as its source when the file has an as_of date", () => {
		const expectedResult = "Data as of 2026-12-04 · from SEC filings";

		const result = asOfLine(apple);

		expect(result).toBe(expectedResult);
	});
});

describe("phoneNameSize", () => {
	it.each([
		["APPLE INC.", "text-4xl", 5],
		["SKYWORKS TECHNOLOGIES INC", "text-4xl", 12],
		["INTERNATIONAL BUSINESS MACHINES CORP", "text-3xl", 13],
		["REGENERON PHARMACEUTICALS INC", "text-3xl", 15],
		["CROWN TELECOMMUNICATIONS CORP", "text-2xl", 18],
	] as const)(
		"should size %s as %s when its longest word has %i letters",
		(name, expectedResult, _letters) => {
			const result = phoneNameSize(name);

			expect(result).toBe(expectedResult);
		},
	);
});
