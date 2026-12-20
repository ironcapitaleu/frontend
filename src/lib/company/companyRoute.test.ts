import { describe, expect, it } from "vitest";

import { companyRoute, periodQuery } from "./companyRoute";

const NO_QUERY = new URLSearchParams();
const QUARTERLY = new URLSearchParams("period=quarterly");

describe("companyRoute", () => {
	it("should return missingCompany when the symbol is not a valid ticker", () => {
		const expectedResult = { kind: "missingCompany" };

		const result = companyRoute("AA..PL", undefined, NO_QUERY);

		expect(result).toEqual(expectedResult);
	});

	it("should return missingTab with the symbol when no tab has the segment", () => {
		const expectedResult = { kind: "missingTab", symbol: "AAPL" };

		const result = companyRoute("AAPL", "news", NO_QUERY);

		expect(result).toEqual(expectedResult);
	});

	it.each(["valuation", "relationships", "management", "overview"])(
		"should redirect to the symbol route when the segment is %s",
		(segment) => {
			const expectedResult = { kind: "redirect", to: "/companies/AAPL" };

			const result = companyRoute("AAPL", segment, NO_QUERY);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should redirect to the lower-case route with the quarterly view when the segment has capitals", () => {
		const expectedResult = {
			kind: "redirect",
			to: "/companies/AAPL/financials?period=quarterly",
		};

		const result = companyRoute("AAPL", "Financials", QUARTERLY);

		expect(result).toEqual(expectedResult);
	});

	it("should drop the quarterly view from the redirect when the tab has no period switch", () => {
		const expectedResult = { kind: "redirect", to: "/companies/AAPL/segments" };

		const result = companyRoute("AAPL", "Segments", QUARTERLY);

		expect(result).toEqual(expectedResult);
	});

	it("should show the tab with the quarterly view when the URL is the tab's own URL", () => {
		const expectedResult = {
			kind: "show",
			symbol: "AAPL",
			tab: "financials",
			period: "quarterly",
		};

		const route = companyRoute("AAPL", "financials", QUARTERLY);
		const result =
			route.kind === "show"
				? {
						kind: route.kind,
						symbol: route.ticker.value,
						tab: route.tab.key,
						period: route.period,
					}
				: route;

		expect(result).toEqual(expectedResult);
	});

	it("should show Overview when the URL has no tab segment", () => {
		const expectedResult = "overview";

		const route = companyRoute("AAPL", undefined, NO_QUERY);
		const result = route.kind === "show" ? route.tab.key : route.kind;

		expect(result).toBe(expectedResult);
	});
});

describe("periodQuery", () => {
	it("should hold period=quarterly when the view is quarterly", () => {
		const expectedResult = { period: "quarterly" };

		const result = periodQuery("quarterly");

		expect(result).toEqual(expectedResult);
	});

	it("should be empty when the view is annual", () => {
		const expectedResult = {};

		const result = periodQuery("annual");

		expect(result).toEqual(expectedResult);
	});
});
