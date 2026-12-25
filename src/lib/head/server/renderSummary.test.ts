// @vitest-environment node

import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import type { CompanyFile } from "../../company/companyFile";
import { parseCompanyFile } from "../../company/parseCompanyFile";
import { renderSummary } from "./renderSummary";

/** The start of a link to a filing. */
const SEC_LINK = '<a href="https://www.sec.gov/';

function countOf(part: string, text: string): number {
	return text.split(part).length - 1;
}

function tabLinks(file: CompanyFile): string[] {
	const html = renderSummary(file, "overview");
	return [...html.matchAll(/href="(\/companies\/[^"]+)"/g)].map(
		([, path]) => path,
	);
}

describe("renderSummary", () => {
	it("should name the ticker and the CIK when the company has both", () => {
		const expectedResult = "AAPL · CIK 0000320193";

		const result = renderSummary(
			parseCompanyFile(goldCompanyFiles.AAPL),
			"overview",
		);

		expect(result).toContain(expectedResult);
	});

	it("should list five filings when the company has more", () => {
		const expectedResult = 5;

		const result = countOf(
			SEC_LINK,
			renderSummary(parseCompanyFile(goldCompanyFiles.AAPL), "overview"),
		);

		expect(result).toBe(expectedResult);
	});

	it("should print the figures of the tab when the tab is Financials", () => {
		const expectedResult = "Operating cash flow";

		const result = renderSummary(
			parseCompanyFile(goldCompanyFiles.AAPL),
			"financials",
		);

		expect(result).toContain(expectedResult);
	});

	it("should link to each tab when the company has figures for all", () => {
		const expectedResult = [
			"/companies/AAPL",
			"/companies/AAPL/financials",
			"/companies/AAPL/segments",
			"/companies/AAPL/returns",
			"/companies/AAPL/capital",
			"/companies/AAPL/filings",
		];

		const result = tabLinks(parseCompanyFile(goldCompanyFiles.AAPL));

		expect(result).toEqual(expectedResult);
	});

	it("should link to no Segments tab when the company reports no segment", () => {
		const file = parseCompanyFile(goldCompanyFiles.AAPL);
		const segments = { ...file.segments, segments: [] };

		const expectedResult = "/companies/AAPL/segments";

		const result = tabLinks({ ...file, segments });

		expect(result).not.toContain(expectedResult);
	});

	it("should fall back to the newest filings when the tab has no figure", () => {
		const file = parseCompanyFile(goldCompanyFiles.AAPL);
		const segments = { ...file.segments, segments: [] };

		const expectedResult = "Newest SEC filings";

		const result = renderSummary({ ...file, segments }, "segments");

		expect(result).toContain(expectedResult);
	});

	it("should leave the filings out when the company has none", () => {
		const file = parseCompanyFile(goldCompanyFiles.AAPL);

		const expectedResult = "Newest SEC filings";

		const result = renderSummary({ ...file, filings: [] }, "overview");

		expect(result).not.toContain(expectedResult);
	});

	it("should name a filing without a link when its accession number is malformed", () => {
		const file = parseCompanyFile(goldCompanyFiles.AAPL);
		const filings = [{ ...file.filings[0], accessionNumber: "unknown" }];

		const expectedResult = { named: true, links: 0 };

		const html = renderSummary({ ...file, filings }, "overview");
		const result = {
			named: html.includes("filed on"),
			links: countOf(SEC_LINK, html),
		};

		expect(result).toEqual(expectedResult);
	});

	// The bundle of Wrangler needs this setting and Vitest does not, so the other tests pass
	// without it.
	it("should set the automatic JSX runtime when Wrangler reads tsconfig.json", () => {
		const expectedResult = /^\s*"jsx": "react-jsx"/m;

		const result = readFileSync("tsconfig.json", "utf8");

		expect(result).toMatch(expectedResult);
	});
});
