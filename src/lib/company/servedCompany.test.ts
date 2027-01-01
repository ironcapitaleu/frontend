import { describe, expect, it } from "vitest";

import {
	SERVED_COMPANY_META,
	servedCompany,
	servedCompanyContent,
} from "./servedCompany";

/** A page whose head holds the meta tag with `content`. */
function pageWith(content: string): ParentNode {
	const page = document.createElement("div");
	page.innerHTML = `<meta name="${SERVED_COMPANY_META}" content="${content}">`;
	return page;
}

describe("servedCompany", () => {
	it("should return the company when the host wrote one", () => {
		const expectedResult = { symbol: "AAPL", cik: "0000320193" };

		const result = servedCompany(
			pageWith(servedCompanyContent(expectedResult)),
		);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["the page has no tag", document.createElement("div")],
		["the tag is empty", pageWith("")],
		["the CIK is not valid", pageWith("AAPL 320193")],
		["the CIK is missing", pageWith("AAPL")],
	])("should return null when %s", (_, page) => {
		const expectedResult = null;

		const result = servedCompany(page);

		expect(result).toBe(expectedResult);
	});
});
