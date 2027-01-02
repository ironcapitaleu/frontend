import { existsSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { COMPANY_TABS, findTab } from "../../company/tabs";
import { companyData, SITE_DATA } from "./structuredData";

const [OVERVIEW, FINANCIALS] = COMPANY_TABS;
const APPLE = {
	cik: "0000320193",
	name: "APPLE INC.",
	filedName: "Apple Inc.",
	tickers: ["AAPL"],
};

describe("companyData", () => {
	it("should name the company and the path to the tab when the tab is not Overview", () => {
		const expectedResult = [
			{
				"@type": "WebPage",
				url: "https://arkadic.com/companies/AAPL/financials",
				about: {
					"@type": "Corporation",
					name: "Apple Inc.",
					identifier: [
						{
							"@type": "PropertyValue",
							propertyID: "CIK",
							value: "0000320193",
						},
						{
							"@type": "PropertyValue",
							propertyID: "ticker",
							value: "AAPL",
						},
					],
				},
			},
			{
				"@type": "BreadcrumbList",
				itemListElement: [
					{
						"@type": "ListItem",
						position: 1,
						name: "Arkadic",
						item: "https://arkadic.com/",
					},
					{
						"@type": "ListItem",
						position: 2,
						name: "Apple Inc.",
						item: "https://arkadic.com/companies/AAPL",
					},
					{
						"@type": "ListItem",
						position: 3,
						name: "Financials",
						item: "https://arkadic.com/companies/AAPL/financials",
					},
				],
			},
		];

		const result = companyData(APPLE, FINANCIALS, null);

		expect(result).toEqual(expectedResult);
	});

	it("should end the path at the company when the tab is Overview", () => {
		const expectedResult = ["Arkadic", "Apple Inc."];

		const [, path] = companyData(APPLE, OVERVIEW, null);
		const result = (path.itemListElement as { name: string }[]).map(
			({ name }) => name,
		);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["income-statement", "Financials", "financials"],
		["balance-sheet", "Balance sheet", "balance-sheet"],
		["cash-flow", "Cash flow", "cash-flow"],
		["segments/business", "Segments", "segments"],
		["segments/products", "Products", "segments/products"],
	])(
		"should end the path at the canonical page when the segment is %s",
		(segment, name, canonical) => {
			const expectedResult = {
				"@type": "ListItem",
				position: 3,
				name,
				item: `https://arkadic.com/companies/AAPL/${canonical}`,
			};

			const [, path] = companyData(APPLE, findTab(segment) ?? OVERVIEW, null);
			const result = (path.itemListElement as unknown[]).at(-1);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should name only the CIK when the company has no ticker", () => {
		const expectedResult = ["CIK"];

		const [page] = companyData({ ...APPLE, tickers: [] }, OVERVIEW, null);
		const { identifier } = page.about as {
			identifier: { propertyID: string }[];
		};
		const result = identifier.map(({ propertyID }) => propertyID);

		expect(result).toEqual(expectedResult);
	});
});

describe("SITE_DATA", () => {
	it("should name a logo that exists in `public/` when the home page names the site", () => {
		const expectedResult = true;

		const logo = SITE_DATA.find(({ logo }) => logo !== undefined)?.logo;
		const result = existsSync(
			`${logo}`.replace("https://arkadic.com/", "public/"),
		);

		expect(result).toBe(expectedResult);
	});
});
