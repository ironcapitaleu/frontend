import { describe, expect, it } from "vitest";

import type { ScreenerRow } from "@/lib/screener/source";

import { makeScreenerRow } from "@/test/fixtures/screener/screener-rows";

import {
	clearFilter,
	companiesShown,
	comparableRows,
	comparableValue,
	DEFAULT_SORT,
	countLeftOut,
	countOtherCurrency,
	countActiveFilters,
	describeActiveFilters,
	EMPTY_FILTERS,
	type FilterDescription,
	type FilterState,
	filterRows,
	hasStoppedFilers,
	median,
	nextSortConfig,
	type SortConfig,
	type SortField,
	type Range,
	setRange,
	sortRows,
	waysBack,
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

/** A range with each end open or closed, and the values it keeps from {@link VALUES}. */
const RANGES: { range: Range; kept: string[] }[] = [
	{ range: { min: 0.2, max: null }, kept: ["0.2", "0.3", "0.4"] },
	{ range: { min: null, max: 0.3 }, kept: ["0.1", "0.2", "0.3"] },
	{ range: { min: 0.2, max: 0.3 }, kept: ["0.2", "0.3"] },
	{
		range: { min: null, max: null },
		kept: ["0.1", "0.2", "0.3", "0.4", "missing"],
	},
];

/** A row per operating margin, named after it, and a row without one. */
const VALUES = [
	...[0.1, 0.2, 0.3, 0.4].map((value) =>
		makeRow(`${value}`, { operatingMarginTtm: value }),
	),
	makeRow("missing"),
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

	it("should keep only the rows in US dollars when a range is on money", () => {
		const rows = [
			makeRow("dollars", { revenueTtm: 12e9 }),
			makeRow("canadian", { currency: "CAD", revenueTtm: 11e9 }),
		];
		const filters = withFilters({
			ranges: { revenueTtm: { min: 10e9, max: null } },
		});

		const expectedResult = ["dollars"];

		const result = ciks(filterRows(rows, filters));

		expect(result).toEqual(expectedResult);
	});

	it.each([
		{ field: "operatingMarginTtm", label: "a ratio" },
		{ field: "sharesOutstanding", label: "a share count" },
	] as const)(
		"should keep a row in another currency when the range is on $label",
		({ field }) => {
			const rows = [makeRow("canadian", { currency: "CAD", [field]: 0.4 })];
			const filters = withFilters({
				ranges: { [field]: { min: 0.3, max: null } },
			});

			const expectedResult = ["canadian"];

			const result = ciks(filterRows(rows, filters));

			expect(result).toEqual(expectedResult);
		},
	);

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

	it("should keep the share class when the search writes its ticker with a dot", () => {
		const rows = [makeScreenerRow({ cik: "1", ticker: "BRK-B" })];
		const filters = withFilters({ search: "brk.b" });

		const expectedResult = rows;

		const result = filterRows(rows, filters);

		expect(result).toEqual(expectedResult);
	});

	it("should keep every row when the search holds only spaces", () => {
		const rows = [makeRow("1"), makeRow("2")];
		const filters = withFilters({ search: "  " });

		const expectedResult = ["1", "2"];

		const result = ciks(filterRows(rows, filters));

		expect(result).toEqual(expectedResult);
	});

	it.each(RANGES)(
		"should keep the rows inside the range and at its ends when the range is $range.min to $range.max",
		({ range, kept }) => {
			const filters = withFilters({ ranges: { operatingMarginTtm: range } });

			const expectedResult = kept;

			const result = ciks(filterRows(VALUES, filters));

			expect(result).toEqual(expectedResult);
		},
	);

	it("should keep a row whose value is null for a filter that is not set", () => {
		const rows = [makeRow("1", { revenueGrowthTtm: 0.3, netDebt: null })];
		const filters = withFilters({
			ranges: { revenueGrowthTtm: { min: 0.2, max: null } },
		});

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
			ranges: {
				operatingMarginTtm: { min: 0.3, max: null },
				sharesChange1y: { min: null, max: 0 },
			},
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

	it.each([
		{ direction: "asc", expectedResult: ["digit", "a", "b2", "b10"] },
		{ direction: "desc", expectedResult: ["b10", "b2", "a", "digit"] },
	] as const)(
		"should order the names without case and read digits as numbers when the direction is $direction",
		({ direction, expectedResult }) => {
			const named = [
				makeRow("b10", { name: "Beta 10" }),
				makeRow("a", { name: "alpha" }),
				makeRow("b2", { name: "BETA 2" }),
				makeRow("digit", { name: "1st Bank" }),
			];

			const result = ciks(sortRows(named, "name", direction));

			expect(result).toEqual(expectedResult);
		},
	);

	it.each([
		{
			direction: "desc" as const,
			expectedResult: ["usd2", "usd1", "usd-none", "cny", "eur9", "eur3"],
		},
		{
			direction: "asc" as const,
			expectedResult: ["usd1", "usd2", "usd-none", "cny", "eur3", "eur9"],
		},
	])(
		"should put each other currency after the US dollar rows when it sorts money $direction",
		({ direction, expectedResult }) => {
			const mixed = [
				makeRow("eur3", { currency: "EUR", revenueTtm: 3 }),
				makeRow("usd1", { revenueTtm: 1 }),
				makeRow("cny", { currency: "CNY", revenueTtm: 900 }),
				makeRow("usd-none"),
				makeRow("eur9", { currency: "EUR", revenueTtm: 9 }),
				makeRow("usd2", { revenueTtm: 2 }),
			];

			const result = ciks(sortRows(mixed, "revenueTtm", direction));

			expect(result).toEqual(expectedResult);
		},
	);

	it("should rank every currency together when it sorts a ratio", () => {
		const mixed = [
			makeRow("low", { operatingMarginTtm: 0.1 }),
			makeRow("euro", { currency: "EUR", operatingMarginTtm: 0.3 }),
			makeRow("high", { operatingMarginTtm: 0.5 }),
		];

		const expectedResult = ["high", "euro", "low"];

		const result = ciks(sortRows(mixed, "operatingMarginTtm", "desc"));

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

describe("countActiveFilters", () => {
	it("should count the stopped filers as a filter when they are included", () => {
		const filters = {
			search: "bank",
			ranges: { equity: { min: 1, max: null } },
		};

		const expectedResult = 3;

		const result = countActiveFilters(filters, true);

		expect(result).toBe(expectedResult);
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
			filters: { ranges: { revenueTtm: { min: 1.5e9, max: null } } },
			expected: { field: "revenueTtm", label: "Revenue", value: "≥ 1.5B" },
		},
		{
			filters: { ranges: { revenueGrowthTtm: { min: 0.2, max: null } } },
			expected: {
				field: "revenueGrowthTtm",
				label: "Revenue growth",
				value: "≥ 20%",
			},
		},
		{
			filters: { ranges: { grossMarginTtm: { min: 0.155, max: null } } },
			expected: {
				field: "grossMarginTtm",
				label: "Gross margin",
				value: "≥ 15.5%",
			},
		},
		{
			filters: { ranges: { operatingMarginTtm: { min: 0.3, max: null } } },
			expected: {
				field: "operatingMarginTtm",
				label: "Operating margin",
				value: "≥ 30%",
			},
		},
		{
			filters: { ranges: { netMarginTtm: { min: -0.05, max: null } } },
			expected: { field: "netMarginTtm", label: "Net margin", value: "≥ −5%" },
		},
		{
			filters: { ranges: { freeCashFlowMarginTtm: { min: 0.15, max: null } } },
			expected: {
				field: "freeCashFlowMarginTtm",
				label: "FCF margin",
				value: "≥ 15%",
			},
		},
		{
			filters: { ranges: { netDebt: { min: null, max: -5e8 } } },
			expected: { field: "netDebt", label: "Net debt", value: "≤ −500M" },
		},
		{
			filters: { ranges: { netDebt: { min: null, max: -0.04 } } },
			expected: { field: "netDebt", label: "Net debt", value: "≤ 0" },
		},
		{
			filters: { ranges: { sharesChange1y: { min: null, max: -0.0001 } } },
			expected: {
				field: "sharesChange1y",
				label: "Common shares, 1Y change",
				value: "≤ 0%",
			},
		},
		{
			filters: { ranges: { revenueTtm: { min: 1e9, max: 1e10 } } },
			expected: { field: "revenueTtm", label: "Revenue", value: "1B to 10B" },
		},
		{
			filters: { ranges: { freeCashFlowTtm: { min: 0, max: null } } },
			expected: {
				field: "freeCashFlowTtm",
				label: "Free cash flow",
				value: "≥ 0",
			},
		},
		{
			filters: { ranges: { netIncomeTtm: { min: 1e9, max: null } } },
			expected: { field: "netIncomeTtm", label: "Net income", value: "≥ 1B" },
		},
		{
			filters: {
				ranges: { researchDevelopmentShareTtm: { min: 0.15, max: null } },
			},
			expected: {
				field: "researchDevelopmentShareTtm",
				label: "R&D share",
				value: "≥ 15%",
			},
		},
		{
			filters: { ranges: { cashAndInvestments: { min: 1e9, max: null } } },
			expected: {
				field: "cashAndInvestments",
				label: "Cash and investments",
				value: "≥ 1B",
			},
		},
		{
			filters: { ranges: { longTermDebt: { min: null, max: 1e9 } } },
			expected: {
				field: "longTermDebt",
				label: "Long-term debt",
				value: "≤ 1B",
			},
		},
		{
			filters: { ranges: { equity: { min: 1e9, max: null } } },
			expected: { field: "equity", label: "Equity", value: "≥ 1B" },
		},
		{
			filters: { ranges: { sharesOutstanding: { min: 1e8, max: null } } },
			expected: {
				field: "sharesOutstanding",
				label: "Common shares outstanding",
				value: "≥ 100M",
			},
		},
		{
			filters: { ranges: { revenueTtm: { min: 1.01e9, max: 1.04e9 } } },
			expected: { field: "revenueTtm", label: "Revenue", value: "about 1B" },
		},
		{
			filters: { ranges: { revenueTtm: { min: 1e9, max: 1e9 } } },
			expected: { field: "revenueTtm", label: "Revenue", value: "1B" },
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
			ranges: {
				sharesChange1y: { min: null, max: 0 },
				revenueTtm: { min: 1e9, max: null },
			},
			search: "a",
		});

		const expectedResult: FilterDescription[] = [
			{ field: "search", label: "Search", value: "a" },
			{ field: "revenueTtm", label: "Revenue", value: "≥ 1B" },
			{
				field: "sharesChange1y",
				label: "Common shares, 1Y change",
				value: "≤ 0%",
			},
		];

		const result = describeActiveFilters(filters);

		expect(result).toEqual(expectedResult);
	});
});

describe("nextSortConfig", () => {
	it.each([
		{ from: DEFAULT_SORT, field: "netDebt", label: "a new field" },
		{
			from: { field: "revenueTtm", direction: "asc" },
			field: "revenueTtm",
			label: "the ascending field",
		},
	] satisfies { from: SortConfig; field: SortField; label: string }[])(
		"should sort descending when $label is activated",
		({ from, field }) => {
			const expectedResult: SortConfig = { field, direction: "desc" };

			const result = nextSortConfig(from, field);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should sort ascending when the descending field is activated again", () => {
		const expectedResult: SortConfig = {
			field: "revenueTtm",
			direction: "asc",
		};

		const result = nextSortConfig(
			{ field: "revenueTtm", direction: "desc" },
			"revenueTtm",
		);

		expect(result).toEqual(expectedResult);
	});

	it("should sort the names from A to Z when the name is a new field", () => {
		const expectedResult: SortConfig = { field: "name", direction: "asc" };

		const result = nextSortConfig(
			{ field: "revenueTtm", direction: "asc" },
			"name",
		);

		expect(result).toEqual(expectedResult);
	});

	it("should sort the names from Z to A when the names sort from A to Z already", () => {
		const expectedResult: SortConfig = { field: "name", direction: "desc" };

		const result = nextSortConfig(DEFAULT_SORT, "name");

		expect(result).toEqual(expectedResult);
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

describe("countLeftOut", () => {
	const filters = withFilters({
		search: "company",
		ranges: {
			operatingMarginTtm: { min: 0.3, max: null },
			netDebt: { min: null, max: 0 },
		},
	});

	it.each([
		{
			label: "the other value meets its range",
			row: { operatingMarginTtm: 0.4 },
			expected: 1,
		},
		{ label: "every value is missing", row: {}, expected: 1 },
		{
			label: "the other value is out of its range",
			row: { operatingMarginTtm: 0.1 },
			expected: 0,
		},
		{
			label: "no value is missing",
			row: { operatingMarginTtm: 0.4, netDebt: -1 },
			expected: 0,
		},
		{
			label: "the ratio is missing and the money is in another currency",
			row: { currency: "EUR", netDebt: -1 },
			expected: 0,
		},
		{
			label: "the money is missing and the company reports in another currency",
			row: { currency: "EUR", operatingMarginTtm: 0.4 },
			expected: 0,
		},
		{
			label: "the name does not match the search",
			row: { name: "Acme" },
			expected: 0,
		},
	])("should count $expected when $label", ({ row, expected }) => {
		const rows = [makeRow("1", row)];

		const expectedResult = expected;

		const result = countLeftOut(rows, filters);

		expect(result).toBe(expectedResult);
	});

	it("should count no row when no range is set", () => {
		const rows = [makeRow("1")];

		const expectedResult = 0;

		const result = countLeftOut(rows, EMPTY_FILTERS);

		expect(result).toBe(expectedResult);
	});
});

describe("countOtherCurrency", () => {
	const filters = withFilters({
		search: "company",
		ranges: {
			operatingMarginTtm: { min: 0.3, max: null },
			revenueTtm: { min: 1e9, max: null },
		},
	});
	const euro = { currency: "EUR", operatingMarginTtm: 0.4, revenueTtm: 5 };

	it.each([
		{ label: "it meets the range of the ratio", row: euro, expected: 1 },
		{
			label: "the ratio is out of its range",
			row: { ...euro, operatingMarginTtm: 0.1 },
			expected: 0,
		},
		{
			label: "the ratio is missing",
			row: { ...euro, operatingMarginTtm: null },
			expected: 1,
		},
		{
			label: "the amount is missing",
			row: { ...euro, revenueTtm: null },
			expected: 1,
		},
		{
			label: "it reports in US dollars",
			row: { ...euro, currency: "USD" },
			expected: 0,
		},
		{
			label: "the name does not match the search",
			row: { ...euro, name: "Acme" },
			expected: 0,
		},
	])("should count $expected when $label", ({ row, expected }) => {
		const rows = [makeRow("1", row)];

		const expectedResult = expected;

		const result = countOtherCurrency(rows, filters);

		expect(result).toBe(expectedResult);
	});

	it("should count no row when no range is on money", () => {
		const rows = [makeRow("1", euro)];
		const ratioOnly = withFilters({
			ranges: { operatingMarginTtm: { min: 0.3, max: null } },
		});

		const expectedResult = 0;

		const result = countOtherCurrency(rows, ratioOnly);

		expect(result).toBe(expectedResult);
	});
});

describe("comparableRows", () => {
	const rows = [makeRow("usd"), makeRow("eur", { currency: "EUR" })];

	it.each([
		{ field: "revenueTtm", currency: "USD", expected: ["usd"] },
		{ field: "revenueTtm", currency: "EUR", expected: ["eur"] },
		{ field: "netMarginTtm", currency: "EUR", expected: ["usd", "eur"] },
		{ field: "sharesOutstanding", currency: "USD", expected: ["usd", "eur"] },
	] as const)(
		"should return $expected when $field compares in $currency",
		({ field, currency, expected }) => {
			const expectedResult = expected;

			const result = ciks(comparableRows(rows, field, currency));

			expect(result).toEqual(expectedResult);
		},
	);
});

describe("comparableValue", () => {
	it.each([
		{ field: "revenueTtm", currency: "USD", expected: 7 },
		{ field: "revenueTtm", currency: "EUR", expected: null },
		{ field: "netMarginTtm", currency: "EUR", expected: 7 },
	] as const)(
		"should return $expected when $field is in $currency",
		({ field, currency, expected }) => {
			const row = makeRow("1", { currency, [field]: 7 });

			const expectedResult = expected;

			const result = comparableValue(row, field);

			expect(result).toBe(expectedResult);
		},
	);
});

describe("setRange", () => {
	it("should replace the range of the field when it has one", () => {
		const filters = withFilters({ ranges: { netDebt: { min: 1, max: 2 } } });

		const expectedResult = withFilters({
			ranges: { netDebt: { min: null, max: 3 } },
		});

		const result = setRange(filters, "netDebt", { min: null, max: 3 });

		expect(result).toEqual(expectedResult);
	});

	it("should keep the ranges of the other fields when one range is set", () => {
		const revenueTtm = { min: 1e9, max: null };
		const netDebt = { min: null, max: 0 };
		const filters = withFilters({ ranges: { revenueTtm } });

		const expectedResult = withFilters({ ranges: { revenueTtm, netDebt } });

		const result = setRange(filters, "netDebt", netDebt);

		expect(result).toEqual(expectedResult);
	});

	it("should put the lower end first when the minimum is above the maximum", () => {
		const expectedResult = withFilters({
			ranges: { revenueTtm: { min: 1e9, max: 1e10 } },
		});

		const result = setRange(EMPTY_FILTERS, "revenueTtm", {
			min: 1e10,
			max: 1e9,
		});

		expect(result).toEqual(expectedResult);
	});

	it("should remove the filter when both ends are open", () => {
		const filters = withFilters({ ranges: { netDebt: { min: 1, max: 2 } } });

		const expectedResult = EMPTY_FILTERS;

		const result = setRange(filters, "netDebt", { min: null, max: null });

		expect(result).toEqual(expectedResult);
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
		const netDebt = { min: null, max: 0 };
		const filters = withFilters({
			search: "msft",
			ranges: { netMarginTtm: { min: 0.2, max: null }, netDebt },
		});

		const expectedResult = withFilters({ search: "msft", ranges: { netDebt } });

		const result = clearFilter(filters, "netMarginTtm");

		expect(result).toEqual(expectedResult);
	});
});

describe("waysBack", () => {
	/** A large company with a low margin, and a small one with a high margin. */
	const rows = [
		makeScreenerRow({ revenueTtm: 200e9, operatingMarginTtm: 0.05 }),
		makeScreenerRow({ revenueTtm: 5e9, operatingMarginTtm: 0.4 }),
	];

	it("should count the companies that each removal brings back when no row matches", () => {
		const filters: FilterState = {
			search: "",
			ranges: {
				revenueTtm: { min: 100e9, max: null },
				operatingMarginTtm: { min: 0.3, max: null },
			},
		};

		const expectedResult = [
			{ field: "revenueTtm", label: "Revenue", value: "≥ 100B", count: 1 },
			{
				field: "operatingMarginTtm",
				label: "Operating margin",
				value: "≥ 30%",
				count: 1,
			},
		];

		const result = waysBack(rows, filters);

		expect(result).toEqual(expectedResult);
	});

	it("should leave a filter out when its removal brings no company back", () => {
		const filters: FilterState = {
			search: "",
			ranges: {
				revenueTtm: { min: 100e9, max: null },
				operatingMarginTtm: { min: 0.9, max: null },
			},
		};

		const expectedResult = ["operatingMarginTtm"];

		const result = waysBack(rows, filters).map((way) => way.field);

		expect(result).toEqual(expectedResult);
	});

	it("should offer the search when only its removal brings companies back", () => {
		const filters: FilterState = { search: "zzz", ranges: {} };

		const expectedResult = [
			{ field: "search", label: "Search", value: "zzz", count: 2 },
		];

		const result = waysBack(rows, filters);

		expect(result).toEqual(expectedResult);
	});
});
