import { describe, expect, it } from "vitest";

import { type CompanyRoute, companyRoute } from "./companyRoute";

const NO_QUERY = new URLSearchParams();
const QUARTERLY = new URLSearchParams("period=quarterly");

/** The parts of a route a test compares: the ticker as its value, the tab as its key. */
function shown(route: CompanyRoute) {
	return route.kind === "show"
		? {
				kind: route.kind,
				symbol: route.ticker.value,
				tab: route.tab.key,
				period: route.period,
			}
		: route;
}

describe("companyRoute", () => {
	it("should return missingCompany when the symbol is not a valid ticker", () => {
		const expectedResult = { kind: "missingCompany" };

		const result = companyRoute("AA..PL", undefined, NO_QUERY);

		expect(result).toEqual(expectedResult);
	});

	it("should return missingCompany when the symbol is not a valid ticker and no tab has the segment", () => {
		const expectedResult = { kind: "missingCompany" };

		const result = companyRoute("AA..PL", "news", NO_QUERY);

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

	it("should redirect to the upper-case ticker when the symbol is in lower case", () => {
		const expectedResult = {
			kind: "redirect",
			to: "/companies/AAPL/financials",
		};

		const result = companyRoute("aapl", "financials", NO_QUERY);

		expect(result).toEqual(expectedResult);
	});

	it("should return missingTab with the upper-case ticker when the symbol is in lower case", () => {
		const expectedResult = { kind: "missingTab", symbol: "AAPL" };

		const result = companyRoute("aapl", "news", NO_QUERY);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the quarterly view when a segment of a tab that waits for data redirects to Overview", () => {
		const expectedResult = {
			kind: "redirect",
			to: "/companies/AAPL?period=quarterly",
		};

		const result = companyRoute("AAPL", "valuation", QUARTERLY);

		expect(result).toEqual(expectedResult);
	});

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

		const result = shown(companyRoute("AAPL", "financials", QUARTERLY));

		expect(result).toEqual(expectedResult);
	});

	it("should show Overview with the annual view when the URL has no tab segment", () => {
		const expectedResult = {
			kind: "show",
			symbol: "AAPL",
			tab: "overview",
			period: "annual",
		};

		const result = shown(companyRoute("AAPL", undefined, NO_QUERY));

		expect(result).toEqual(expectedResult);
	});
});
