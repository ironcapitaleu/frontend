// @vitest-environment node

import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { parseCompanyFile } from "../../company/parseCompanyFile";
import { renderSummary } from "./renderSummary";

function countOf(part: string, text: string): number {
	return text.split(part).length - 1;
}

describe("renderSummary", () => {
	it("should name the ticker and the CIK when the company has both", () => {
		const expectedResult = "AAPL · CIK 0000320193";

		const result = renderSummary(parseCompanyFile(goldCompanyFiles.AAPL));

		expect(result).toContain(expectedResult);
	});

	it("should list five filings when the company has more", () => {
		const expectedResult = 5;

		const result = countOf(
			"<li",
			renderSummary(parseCompanyFile(goldCompanyFiles.AAPL)),
		);

		expect(result).toBe(expectedResult);
	});

	it("should leave the filings out when the company has none", () => {
		const file = parseCompanyFile(goldCompanyFiles.AAPL);

		const expectedResult = "Newest SEC filings";

		const result = renderSummary({ ...file, filings: [] });

		expect(result).not.toContain(expectedResult);
	});

	it("should name a filing without a link when its accession number is malformed", () => {
		const file = parseCompanyFile(goldCompanyFiles.AAPL);
		const filings = [{ ...file.filings[0], accessionNumber: "unknown" }];

		const expectedResult = { filings: 1, links: 0 };

		const html = renderSummary({ ...file, filings });
		const result = {
			filings: countOf("<li", html),
			links: countOf("<a ", html),
		};

		expect(result).toEqual(expectedResult);
	});

	// Wrangler reads only `tsconfig.json` when it bundles the function. Vitest does not use that
	// file, so the other tests pass without the setting.
	it("should compile without a React import when Wrangler reads tsconfig.json", () => {
		const expectedResult = /^\s*"jsx": "react-jsx"/m;

		const result = readFileSync("tsconfig.json", "utf8");

		expect(result).toMatch(expectedResult);
	});
});
