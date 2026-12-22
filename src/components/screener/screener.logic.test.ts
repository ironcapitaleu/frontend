import { describe, expect, it } from "vitest";

import type { ScreenerRow } from "@/lib/screener/source";

import {
	type BoundField,
	boundRowField,
	clearFilter,
	companiesShown,
	describeActiveFilters,
	EMPTY_FILTERS,
	type FilterDescription,
	type FilterState,
	filterRows,
	hasStoppedFilers,
	median,
	nextSortConfig,
	type NumericRowField,
	sortRows,
} from "./screener.logic";

/** A row with every numeric field `null`, and `overrides` on top. */
function makeRow(
	cik: string,
	overrides: Partial<ScreenerRow> = {},
): ScreenerRow {
	return {
		cik,
		ticker: `T${cik}`,
		name: `Company ${cik}`,
		currency: "USD",
		latestQuarterEnd: "2026-09-30",
		active: true,
		latestFiled: "2026-10-30",
		revenueTtm: null,
		revenueGrowthTtm: null,
		grossMarginTtm: null,
		operatingMarginTtm: null,
		netIncomeTtm: null,
		netMarginTtm: null,
		researchDevelopmentShareTtm: null,
		freeCashFlowTtm: null,
		freeCashFlowMarginTtm: null,
		cashAndInvestments: null,
		longTermDebt: null,
		netDebt: null,
		equity: null,
		sharesOutstanding: null,
		sharesChange1y: null,
		...overrides,
	};
}

function withFilters(overrides: Partial<FilterState>): FilterState {
	return { ...EMPTY_FILTERS, ...overrides };
}

/** The ciks of `rows`, in order. */
function ciks(rows: readonly ScreenerRow[]): string[] {
	return rows.map((row) => row.cik);
}

/**
 * Each bound filter with its row field, a bound, and a value beyond the bound.
 * A minimum excludes a smaller value, a maximum a larger one.
 */
const BOUNDS: {
	field: BoundField;
	rowField: NumericRowField;
	bound: number;
	beyond: number;
}[] = [
	{ field: "revenueMin", rowField: "revenueTtm", bound: 1e9, beyond: 9e8 },
	{
		field: "revenueGrowthMin",
		rowField: "revenueGrowthTtm",
		bound: 0.2,
		beyond: 0.19,
	},
	{
		field: "grossMarginMin",
		rowField: "grossMarginTtm",
		bound: 0.4,
		beyond: 0.39,
	},
	{
		field: "operatingMarginMin",
		rowField: "operatingMarginTtm",
		bound: 0.3,
		beyond: 0.29,
	},
	{ field: "netMarginMin", rowField: "netMarginTtm", bound: 0.1, beyond: 0.09 },
	{
		field: "freeCashFlowMarginMin",
		rowField: "freeCashFlowMarginTtm",
		bound: 0.15,
		beyond: 0.14,
	},
	{ field: "netDebtMax", rowField: "netDebt", bound: 0, beyond: 1e6 },
	{
		field: "sharesChange1yMax",
		rowField: "sharesChange1y",
		bound: 0,
		beyond: 0.01,
	},
];

describe("hasStoppedFilers", () => {
	it("should give true when a row stopped filing", () => {
		const rows = [makeRow("1"), makeRow("2", { active: false })];

		const expectedResult = true;

		const result = hasStoppedFilers(rows);

		expect(result).toBe(expectedResult);
	});

	it("should give false when every row files now", () => {
		const rows = [makeRow("1"), makeRow("2")];

		const expectedResult = false;

		const result = hasStoppedFilers(rows);

		expect(result).toBe(expectedResult);
	});
});

describe("companiesShown", () => {
	it("should keep only the active rows when the switch is off", () => {
		const rows = [makeRow("1"), makeRow("2", { active: false }), makeRow("3")];

		const expectedResult = ["1", "3"];

		const result = companiesShown(rows, false).map((row) => row.cik);

		expect(result).toEqual(expectedResult);
	});

	it("should keep every row when the switch is on", () => {
		const rows = [makeRow("1"), makeRow("2", { active: false }), makeRow("3")];

		const expectedResult = ["1", "2", "3"];

		const result = companiesShown(rows, true).map((row) => row.cik);

		expect(result).toEqual(expectedResult);
	});
});

describe("filterRows", () => {
	it("should keep every row when no filter is set", () => {
		const rows = [makeRow("1"), makeRow("2", { revenueTtm: 5e9 })];

		const expectedResult = ["1", "2"];

		const result = ciks(filterRows(rows, EMPTY_FILTERS));

		expect(result).toEqual(expectedResult);
	});

	it.each([
		{ search: "company 1", label: "the name", expected: ["1"] },
		{ search: "t2", label: "the ticker in another case", expected: ["2"] },
		{ search: "zzz", label: "neither the name nor a ticker", expected: [] },
		{
			search: " company 1 ",
			label: "the name, with spaces around",
			expected: ["1"],
		},
	])(
		"should keep the rows that match $label when the search is set",
		({ search, expected }) => {
			const rows = [makeRow("1", { ticker: null }), makeRow("2")];
			const filters = withFilters({ search });

			const expectedResult = expected;

			const result = ciks(filterRows(rows, filters));

			expect(result).toEqual(expectedResult);
		},
	);

	it("should keep every row when the search holds only spaces", () => {
		const rows = [makeRow("1"), makeRow("2")];
		const filters = withFilters({ search: "  " });

		const expectedResult = ["1", "2"];

		const result = ciks(filterRows(rows, filters));

		expect(result).toEqual(expectedResult);
	});

	it.each(BOUNDS)(
		"should keep the row at the bound and drop the row beyond it when $field is set",
		({ field, rowField, bound, beyond }) => {
			const rows = [
				makeRow("at", { [rowField]: bound }),
				makeRow("beyond", { [rowField]: beyond }),
			];
			const filters = withFilters({ [field]: bound });

			const expectedResult = ["at"];

			const result = ciks(filterRows(rows, filters));

			expect(result).toEqual(expectedResult);
		},
	);

	it.each(BOUNDS)(
		"should drop a row whose value is null when $field is set",
		({ field, bound }) => {
			const rows = [makeRow("missing")];
			const filters = withFilters({ [field]: bound });

			const expectedResult: string[] = [];

			const result = ciks(filterRows(rows, filters));

			expect(result).toEqual(expectedResult);
		},
	);

	it("should keep a row whose value is null for a filter that is not set", () => {
		const rows = [makeRow("1", { revenueGrowthTtm: 0.3, netDebt: null })];
		const filters = withFilters({ revenueGrowthMin: 0.2 });

		const expectedResult = ["1"];

		const result = ciks(filterRows(rows, filters));

		expect(result).toEqual(expectedResult);
	});

	it("should keep only the rows that meet every filter when several are set", () => {
		const rows = [
			makeRow("both", { operatingMarginTtm: 0.35, sharesChange1y: -0.02 }),
			makeRow("margin only", {
				operatingMarginTtm: 0.35,
				sharesChange1y: 0.02,
			}),
			makeRow("shares only", {
				operatingMarginTtm: 0.1,
				sharesChange1y: -0.02,
			}),
		];
		const filters = withFilters({
			operatingMarginMin: 0.3,
			sharesChange1yMax: 0,
		});

		const expectedResult = ["both"];

		const result = ciks(filterRows(rows, filters));

		expect(result).toEqual(expectedResult);
	});
});

describe("sortRows", () => {
	const rows = [
		makeRow("mid", { netDebt: 0 }),
		makeRow("missing", { netDebt: null }),
		makeRow("low", { netDebt: -5e9 }),
		makeRow("high", { netDebt: 5e9 }),
	];

	it("should order the rows from low to high with null last when the direction is ascending", () => {
		const expectedResult = ["low", "mid", "high", "missing"];

		const result = ciks(sortRows(rows, "netDebt", "asc"));

		expect(result).toEqual(expectedResult);
	});

	it("should order the rows from high to low with null last when the direction is descending", () => {
		const expectedResult = ["high", "mid", "low", "missing"];

		const result = ciks(sortRows(rows, "netDebt", "desc"));

		expect(result).toEqual(expectedResult);
	});

	it("should keep the input order of rows when their values are equal", () => {
		const tied = [
			makeRow("first", { revenueGrowthTtm: 0.1 }),
			makeRow("second", { revenueGrowthTtm: 0.1 }),
			makeRow("third", { revenueGrowthTtm: 0.1 }),
		];

		const expectedResult = ["first", "second", "third"];

		const result = ciks(sortRows(tied, "revenueGrowthTtm", "desc"));

		expect(result).toEqual(expectedResult);
	});

	it("should not reorder the input array when it sorts the rows", () => {
		const input = [...rows];

		const expectedResult = ["mid", "missing", "low", "high"];

		sortRows(input, "netDebt", "asc");
		const result = ciks(input);

		expect(result).toEqual(expectedResult);
	});
});

describe("describeActiveFilters", () => {
	it("should return no description when no filter is set", () => {
		const filters = EMPTY_FILTERS;

		const expectedResult: FilterDescription[] = [];

		const result = describeActiveFilters(filters);

		expect(result).toEqual(expectedResult);
	});

	it("should return no description when the search holds only spaces", () => {
		const filters = withFilters({ search: "  " });

		const expectedResult: FilterDescription[] = [];

		const result = describeActiveFilters(filters);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		{
			filters: { search: "apple" },
			expected: { field: "search", label: "Search", value: "apple" },
		},
		{
			filters: { search: " apple " },
			expected: { field: "search", label: "Search", value: "apple" },
		},
		{
			filters: { revenueMin: 1.5e9 },
			expected: { field: "revenueMin", label: "Revenue", value: "≥ 1.5B" },
		},
		{
			filters: { revenueGrowthMin: 0.2 },
			expected: {
				field: "revenueGrowthMin",
				label: "Revenue growth",
				value: "≥ 20%",
			},
		},
		{
			filters: { grossMarginMin: 0.155 },
			expected: {
				field: "grossMarginMin",
				label: "Gross margin",
				value: "≥ 15.5%",
			},
		},
		{
			filters: { operatingMarginMin: 0.3 },
			expected: {
				field: "operatingMarginMin",
				label: "Operating margin",
				value: "≥ 30%",
			},
		},
		{
			filters: { netMarginMin: -0.05 },
			expected: { field: "netMarginMin", label: "Net margin", value: "≥ −5%" },
		},
		{
			filters: { freeCashFlowMarginMin: 0.15 },
			expected: {
				field: "freeCashFlowMarginMin",
				label: "FCF margin",
				value: "≥ 15%",
			},
		},
		{
			filters: { netDebtMax: -5e8 },
			expected: { field: "netDebtMax", label: "Net debt", value: "≤ −500M" },
		},
		{
			filters: { netDebtMax: -0.04 },
			expected: { field: "netDebtMax", label: "Net debt", value: "≤ 0" },
		},
		{
			filters: { sharesChange1yMax: -0.0001 },
			expected: {
				field: "sharesChange1yMax",
				label: "Common shares, 1Y change",
				value: "≤ 0%",
			},
		},
	] satisfies {
		filters: Partial<FilterState>;
		expected: FilterDescription;
	}[])(
		"should name the filter with its bound when $expected.field is set to $expected.value",
		({ filters, expected }) => {
			const state = withFilters(filters);

			const expectedResult = [expected];

			const result = describeActiveFilters(state);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should list the filters in the order of the design when several are set", () => {
		const filters = withFilters({
			sharesChange1yMax: 0,
			revenueMin: 1e9,
			search: "a",
		});

		const expectedResult: FilterDescription[] = [
			{ field: "search", label: "Search", value: "a" },
			{ field: "revenueMin", label: "Revenue", value: "≥ 1B" },
			{
				field: "sharesChange1yMax",
				label: "Common shares, 1Y change",
				value: "≤ 0%",
			},
		];

		const result = describeActiveFilters(filters);

		expect(result).toEqual(expectedResult);
	});
});

describe("nextSortConfig", () => {
	it("should sort ascending when the first field is activated on unsorted rows", () => {
		const expectedResult = { field: "revenueTtm", direction: "asc" };

		const result = nextSortConfig(null, "revenueTtm");

		expect(result).toEqual(expectedResult);
	});

	it("should sort ascending when a new field is activated", () => {
		const previous = { field: "netDebt", direction: "desc" } as const;

		const expectedResult = { field: "revenueTtm", direction: "asc" };

		const result = nextSortConfig(previous, "revenueTtm");

		expect(result).toEqual(expectedResult);
	});

	it("should sort descending when the ascending field is activated again", () => {
		const previous = { field: "revenueTtm", direction: "asc" } as const;

		const expectedResult = { field: "revenueTtm", direction: "desc" };

		const result = nextSortConfig(previous, "revenueTtm");

		expect(result).toEqual(expectedResult);
	});

	it("should remove the sort when the descending field is activated again", () => {
		const previous = { field: "revenueTtm", direction: "desc" } as const;

		const expectedResult = null;

		const result = nextSortConfig(previous, "revenueTtm");

		expect(result).toBe(expectedResult);
	});
});

describe("median", () => {
	it("should return the middle value when the count is odd", () => {
		const values = [9, 1, 5];

		const expectedResult = 5;

		const result = median(values);

		expect(result).toBe(expectedResult);
	});

	it("should return the mean of the two middle values when the count is even", () => {
		const values = [4, 1, 3, 2];

		const expectedResult = 2.5;

		const result = median(values);

		expect(result).toBe(expectedResult);
	});

	it("should ignore null entries when some values are missing", () => {
		const values = [null, 7, null, 3, 5];

		const expectedResult = 5;

		const result = median(values);

		expect(result).toBe(expectedResult);
	});

	it("should ignore NaN entries when a value is not a number", () => {
		const values = [Number.NaN, 4, 2];

		const expectedResult = 3;

		const result = median(values);

		expect(result).toBe(expectedResult);
	});

	it("should return null when no number is present", () => {
		const values = [null, null];

		const expectedResult = null;

		const result = median(values);

		expect(result).toBe(expectedResult);
	});
});

describe("boundRowField", () => {
	it("should return the field of the row that a filter bounds when given a bound field", () => {
		const field = "netDebtMax";

		const expectedResult: NumericRowField = "netDebt";

		const result = boundRowField(field);

		expect(result).toBe(expectedResult);
	});
});

describe("clearFilter", () => {
	it("should set the field back to its empty value when the filter is cleared", () => {
		const filters: FilterState = { ...EMPTY_FILTERS, search: "msft" };

		const expectedResult = EMPTY_FILTERS;

		const result = clearFilter(filters, "search");

		expect(result).toEqual(expectedResult);
	});

	it("should keep the other filters when one filter is cleared", () => {
		const filters: FilterState = {
			...EMPTY_FILTERS,
			search: "msft",
			netMarginMin: 0.2,
		};

		const expectedResult: FilterState = { ...EMPTY_FILTERS, search: "msft" };

		const result = clearFilter(filters, "netMarginMin");

		expect(result).toEqual(expectedResult);
	});
});
