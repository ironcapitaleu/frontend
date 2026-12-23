import { describe, expect, it } from "vitest";

import { makeScreenerRow } from "@/test/fixtures/screener/screener-rows";

import { DEFAULT_SORT, EMPTY_FILTERS, type SortConfig } from "./screener.logic";
import {
	MOBILE_SORTS,
	type PageStep,
	pageStepFor,
	type ResultsView,
	sortMenuOptions,
} from "./screenerResults.logic";

const ROWS = [makeScreenerRow({ cik: "0000000001" })];
const PAGE = 10;

/** A step after one "Show more" on the view with `ROWS`, no filter, and the default sort. */
const SHOWN_MORE: PageStep = {
	rows: ROWS,
	filters: EMPTY_FILTERS,
	sortConfig: DEFAULT_SORT,
	count: 2 * PAGE,
};

describe("sortMenuOptions", () => {
	it("should offer the listed sorts when the menu lists the sort in force", () => {
		const expectedResult = MOBILE_SORTS;

		const result = sortMenuOptions({ field: "netDebt", direction: "asc" });

		expect(result).toBe(expectedResult);
	});

	it("should name an ascending header sort as lowest first when the menu does not list it", () => {
		const expectedResult = "Gross margin, lowest first";

		const result = sortMenuOptions({
			field: "grossMarginTtm",
			direction: "asc",
		}).at(-1)?.label;

		expect(result).toBe(expectedResult);
	});

	it("should name a descending header sort as highest first when the menu does not list it", () => {
		const expectedResult = "Gross margin, highest first";

		const result = sortMenuOptions({
			field: "grossMarginTtm",
			direction: "desc",
		}).at(-1)?.label;

		expect(result).toBe(expectedResult);
	});

	it("should name the reversed name sort as Z to A when the menu does not list it", () => {
		const expectedResult = "Name, Z to A";

		const result = sortMenuOptions({ field: "name", direction: "desc" }).at(
			-1,
		)?.label;

		expect(result).toBe(expectedResult);
	});
});

describe("pageStepFor", () => {
	it("should keep the step when the view is the same", () => {
		const expectedResult = 2 * PAGE;

		const result = pageStepFor(
			SHOWN_MORE,
			{ rows: ROWS, filters: EMPTY_FILTERS, sortConfig: DEFAULT_SORT },
			PAGE,
		).count;

		expect(result).toBe(expectedResult);
	});

	it("should store the new view when the view changes", () => {
		const view: ResultsView = {
			rows: [makeScreenerRow({ cik: "0000000002" })],
			filters: { ...EMPTY_FILTERS, search: "Acme" },
			sortConfig: { field: "revenueTtm", direction: "asc" },
		};

		const expectedResult: PageStep = { ...view, count: PAGE };

		const result = pageStepFor(SHOWN_MORE, view, PAGE);

		expect(result).toEqual(expectedResult);
	});

	it("should show one page again when the rows change", () => {
		const expectedResult = PAGE;

		const result = pageStepFor(
			SHOWN_MORE,
			{ rows: [...ROWS], filters: EMPTY_FILTERS, sortConfig: DEFAULT_SORT },
			PAGE,
		).count;

		expect(result).toBe(expectedResult);
	});

	it("should show one page again when the search changes", () => {
		const expectedResult = PAGE;

		const result = pageStepFor(
			SHOWN_MORE,
			{
				rows: ROWS,
				filters: { ...EMPTY_FILTERS, search: "Company" },
				sortConfig: DEFAULT_SORT,
			},
			PAGE,
		).count;

		expect(result).toBe(expectedResult);
	});

	it("should show one page again when the sort changes", () => {
		const expectedResult = PAGE;

		const result = pageStepFor(
			SHOWN_MORE,
			{
				rows: ROWS,
				filters: EMPTY_FILTERS,
				sortConfig: { field: "revenueTtm", direction: "asc" },
			},
			PAGE,
		).count;

		expect(result).toBe(expectedResult);
	});

	it("should show one page when the sort returns to the default after Show more", () => {
		const ascending: SortConfig = { field: "revenueTtm", direction: "asc" };
		const views: ResultsView[] = [ascending, DEFAULT_SORT].map(
			(sortConfig) => ({ rows: ROWS, filters: EMPTY_FILTERS, sortConfig }),
		);

		const expectedResult = PAGE;

		const result = views.reduce<PageStep>(
			(step, view) => pageStepFor(step, view, PAGE),
			SHOWN_MORE,
		).count;

		expect(result).toBe(expectedResult);
	});
});
