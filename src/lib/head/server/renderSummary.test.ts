// @vitest-environment node

import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import { parseCompanyFile } from "../../company/parseCompanyFile";
import { renderSummary } from "./renderSummary";

/** The start of a link to a filing. */
const SEC_LINK = '<a href="https://www.sec.gov/';

function countOf(part: string, text: string): number {
	return text.split(part).length - 1;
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

	it.each([
		["link", "Overview", "overview", true],
		["not link", "Financials", "financials", false],
	] as const)(
		"should %s to a company of the same industry when the tab is %s",
		(_, __, tab, expectedResult) => {
			const file = parseCompanyFile({
				...minimalCompanyFile(),
				same_industry: [{ ticker: "DELL", name: "DELL TECHNOLOGIES INC." }],
			});

			const result = renderSummary(file, tab).includes(
				'<a href="/companies/DELL"',
			);

			expect(result).toBe(expectedResult);
		},
	);

	it("should link to the six tabs when a crawler reads a company page", () => {
		const expectedResult = [
			"/companies/AAPL",
			"/companies/AAPL/financials",
			"/companies/AAPL/segments",
			"/companies/AAPL/returns",
			"/companies/AAPL/capital",
			"/companies/AAPL/filings",
		];

		const html = renderSummary(
			parseCompanyFile(goldCompanyFiles.AAPL),
			"overview",
		);
		const result = [...html.matchAll(/href="(\/companies\/[^"]+)"/g)].map(
			([, path]) => path,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should mark only the link of the current tab when a tab is open", () => {
		const expectedResult = ["/companies/AAPL/financials"];

		const html = renderSummary(
			parseCompanyFile(goldCompanyFiles.AAPL),
			"financials",
		);
		const result = [
			...html.matchAll(/href="([^"]+)" aria-current="page"/g),
		].map(([, path]) => path);

		expect(result).toEqual(expectedResult);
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
