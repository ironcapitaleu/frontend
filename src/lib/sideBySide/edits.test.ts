import { describe, expect, it } from "vitest";

import { addCompany, lowestFreeSlot, nextFocus, removeCompany } from "./edits";
import { DEFAULT_SIDE_BY_SIDE_VIEW, type SideBySideView } from "./url";

/** A view that holds `tickers` in order, with `""` as a free slot. */
function viewOf(tickers: string[], focus: string[] = []): SideBySideView {
	return {
		...DEFAULT_SIDE_BY_SIDE_VIEW,
		companies: tickers.map((ticker) =>
			ticker === "" ? null : { ticker, known: true },
		),
		focus,
	};
}

/** The tickers of the slots of `view`, with `""` as a free slot. */
function tickersOf(view: SideBySideView): string[] {
	return view.companies.map((entry) => entry?.ticker ?? "");
}

describe("lowestFreeSlot", () => {
	it("should give the free slot in the middle when one is free", () => {
		const companies = viewOf(["AAPL", "", "NVDA"]).companies;

		const expectedResult = 1;

		const result = lowestFreeSlot(companies);

		expect(result).toBe(expectedResult);
	});

	it("should give the slot after the last company when no slot in the middle is free", () => {
		const companies = viewOf(["AAPL", "MSFT"]).companies;

		const expectedResult = 2;

		const result = lowestFreeSlot(companies);

		expect(result).toBe(expectedResult);
	});

	it("should give -1 when every slot is held", () => {
		const companies = viewOf([
			"AAPL",
			"MSFT",
			"NVDA",
			"META",
			"TSLA",
		]).companies;

		const expectedResult = -1;

		const result = lowestFreeSlot(companies);

		expect(result).toBe(expectedResult);
	});
});

describe("addCompany", () => {
	it("should put the company in the lowest free slot when a slot in the middle is free", () => {
		const view = viewOf(["AAPL", "", "NVDA"]);

		const expectedResult = ["AAPL", "META", "NVDA"];

		const result = tickersOf(addCompany(view, "META"));

		expect(result).toEqual(expectedResult);
	});

	it("should put the company after the last one when no slot in the middle is free", () => {
		const view = viewOf(["AAPL"]);

		const expectedResult = ["AAPL", "MSFT"];

		const result = tickersOf(addCompany(view, "MSFT"));

		expect(result).toEqual(expectedResult);
	});

	it("should leave the view as it is when every slot is held", () => {
		const view = viewOf(["AAPL", "MSFT", "NVDA", "META", "TSLA"]);

		const expectedResult = view;

		const result = addCompany(view, "AMZN");

		expect(result).toBe(expectedResult);
	});
});

describe("removeCompany", () => {
	it("should free the slot and keep the other slots when a company in the middle is removed", () => {
		const view = viewOf(["AAPL", "MSFT", "NVDA"]);

		const expectedResult = ["AAPL", "", "NVDA"];

		const result = tickersOf(removeCompany(view, 1));

		expect(result).toEqual(expectedResult);
	});

	it("should take the company out of the focus when a focused company is removed", () => {
		const view = viewOf(["AAPL", "MSFT", "NVDA"], ["MSFT", "NVDA"]);

		const expectedResult = ["NVDA"];

		const result = removeCompany(view, 1).focus;

		expect(result).toEqual(expectedResult);
	});
});

describe("nextFocus", () => {
	it("should keep a ticker that cannot take the focus after the next focus when another chip is clicked", () => {
		const focus = ["META"];

		const expectedResult = ["AAPL", "META"];

		const result = nextFocus(focus, ["AAPL"], ["AAPL", "NVDA"]);

		expect(result).toEqual(expectedResult);
	});

	it("should drop a ticker that can take the focus when the next focus leaves it out", () => {
		const focus = ["AAPL", "NVDA"];

		const expectedResult = ["NVDA"];

		const result = nextFocus(focus, ["NVDA"], ["AAPL", "NVDA"]);

		expect(result).toEqual(expectedResult);
	});

	it("should clear a ticker that cannot take the focus when the next focus is empty", () => {
		const focus = ["AAPL", "META"];

		const expectedResult: string[] = [];

		const result = nextFocus(focus, [], ["AAPL", "NVDA"]);

		expect(result).toEqual(expectedResult);
	});
});
