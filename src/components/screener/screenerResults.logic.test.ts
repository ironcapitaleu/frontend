import { describe, expect, it } from "vitest";

import { makeScreenerRow } from "@/test/fixtures/screener/screener-rows";

import { DEFAULT_SORT, EMPTY_FILTERS, type SortConfig } from "./screener.logic";
import {
	listColumns,
	type PageStep,
	pageStepFor,
	type ResultsView,
	sortedName,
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

describe("listColumns", () => {
	const ANY_RANGE = { min: 0, max: null };

	it.each([
		{
			label: "no filter is set",
			fields: [],
			sort: DEFAULT_SORT,
			expected: ["Revenue", "Growth", "Op. margin", "FCF margin"],
		},
		{
			label: "two filters are set",
			fields: ["netDebt", "grossMarginTtm"],
			sort: DEFAULT_SORT,
			expected: ["Gross margin", "Net debt", "Revenue", "Growth"],
		},
		{
			label: "a filter is set on a default figure",
			fields: ["freeCashFlowMarginTtm"],
			sort: DEFAULT_SORT,
			expected: ["FCF margin", "Revenue", "Growth", "Op. margin"],
		},
		{
			label: "more than four filters are set",
			fields: [
				"revenueTtm",
				"grossMarginTtm",
				"netMarginTtm",
				"netDebt",
				"sharesChange1y",
			],
			sort: DEFAULT_SORT,
			expected: ["Revenue", "Gross margin", "Net margin", "Net debt"],
		},
		{
			label: "a filter is set on a figure outside the default columns",
			fields: ["equity"],
			sort: DEFAULT_SORT,
			expected: ["Equity", "Revenue", "Growth", "Op. margin"],
		},
		{
			label: "the list sorts by a figure outside the four",
			fields: [],
			sort: { field: "netDebt", direction: "desc" },
			expected: ["Revenue", "Growth", "Op. margin", "Net debt"],
		},
	] as const)(
		"should give $expected when $label",
		({ fields, sort, expected }) => {
			const ranges = Object.fromEntries(
				fields.map((field) => [field, ANY_RANGE]),
			);

			const expectedResult = expected;

			const result = listColumns({ search: "", ranges }, sort).map(
				({ short }) => short,
			);

			expect(result).toEqual(expectedResult);
		},
	);
});

describe("sortedName", () => {
	it.each([
		{ field: "name", direction: "asc", expected: "Head, A to Z" },
		{ field: "name", direction: "desc", expected: "Head, Z to A" },
		{ field: "revenueTtm", direction: "asc", expected: "Head, lowest first" },
		{ field: "revenueTtm", direction: "desc", expected: "Head, highest first" },
	] as const)(
		"should give $expected when $field sorts $direction",
		({ field, direction, expected }) => {
			const expectedResult = expected;

			const result = sortedName("Head", { field, direction });

			expect(result).toBe(expectedResult);
		},
	);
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
