import { describe, expect, it } from "vitest";

import { makeScreenerRow } from "@/test/fixtures/screener/screener-rows";

import {
	boundText,
	countMissing,
	type DraftReading,
	rangeOptions,
	readDraft,
	UNEDITED,
} from "./filterMenu.logic";
import {
	EMPTY_FILTERS,
	type FieldUnit,
	type FilterState,
	type Range,
} from "./screener.logic";

const OPEN: Range = { min: null, max: null };

/** Three companies: a large one, a small one, and one without a revenue. */
const ROWS = [
	makeScreenerRow({ revenueTtm: 200e9, operatingMarginTtm: 0.35 }),
	makeScreenerRow({ revenueTtm: 5e9, operatingMarginTtm: 0.1 }),
	makeScreenerRow({ revenueTtm: null, operatingMarginTtm: 0.35 }),
];

describe("rangeOptions", () => {
	it("should name each range after its bounds when the field holds an amount", () => {
		const expectedResult = [
			"At least 100B",
			"10B to 100B",
			"1B to 10B",
			"100M to 1B",
			"At most 100M",
		];

		const result = rangeOptions(ROWS, EMPTY_FILTERS, "revenueTtm").map(
			(option) => option.label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should name each range after its bounds when the field holds a ratio", () => {
		const expectedResult = [
			"At most −2%",
			"At most 0%",
			"At most 2%",
			"At least 2%",
		];

		const result = rangeOptions(ROWS, EMPTY_FILTERS, "sharesChange1y").map(
			(option) => option.label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should count the companies of each range when no filter is set", () => {
		const expectedResult = [1, 0, 1, 0, 0];

		const result = rangeOptions(ROWS, EMPTY_FILTERS, "revenueTtm").map(
			(option) => option.count,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should count only the matches of the other filters when another field has a filter", () => {
		const filters: FilterState = {
			search: "",
			ranges: { operatingMarginTtm: { min: 0.3, max: null } },
		};

		const expectedResult = [1, 0, 0, 0, 0];

		const result = rangeOptions(ROWS, filters, "revenueTtm").map(
			(option) => option.count,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the count of every range when the field itself has a filter", () => {
		const filters: FilterState = {
			search: "",
			ranges: { revenueTtm: { min: 100e9, max: null } },
		};

		const expectedResult = [1, 0, 1, 0, 0];

		const result = rangeOptions(ROWS, filters, "revenueTtm").map(
			(option) => option.count,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should mark only the range in force when the field has a filter", () => {
		const filters: FilterState = {
			search: "",
			ranges: { revenueTtm: { min: 1e9, max: 10e9 } },
		};

		const expectedResult = ["1B to 10B"];

		const result = rangeOptions(ROWS, filters, "revenueTtm")
			.filter((option) => option.active)
			.map((option) => option.label);

		expect(result).toEqual(expectedResult);
	});

	it("should give no range when the field has no ready-made ranges", () => {
		const expectedResult: unknown[] = [];

		const result = rangeOptions(ROWS, EMPTY_FILTERS, "netIncomeTtm");

		expect(result).toEqual(expectedResult);
	});
});

describe("countMissing", () => {
	it("should count the companies without a value when some hold none", () => {
		const expectedResult = 1;

		const result = countMissing(ROWS, "revenueTtm");

		expect(result).toBe(expectedResult);
	});
});

describe("readDraft", () => {
	it.each<[string, FieldUnit, number | null]>([
		["1.5B", "amount", 1.5e9],
		["300 m", "amount", 300e6],
		["2T", "amount", 2e12],
		["40k", "amount", 40e3],
		["4.1B", "amount", 4_100_000_000],
		["8.3B", "amount", 8_300_000_000],
		["1,000,000", "amount", 1e6],
		[".5b", "amount", 0.5e9],
		["-2B", "amount", -2e9],
		["−2B", "amount", -2e9],
		["-0", "amount", 0],
		["20%", "ratio", 0.2],
		["20", "ratio", 0.2],
		["0.2", "ratio", 0.002],
		["1.1%", "ratio", 0.011],
		["−2.5%", "ratio", -0.025],
		["", "ratio", null],
		["   ", "amount", null],
	])("should read %j as a bound when the unit is %s", (text, unit, bound) => {
		const expectedResult: DraftReading = {
			valid: true,
			range: { min: bound, max: null },
		};

		const result = readDraft({ min: text, max: null }, OPEN, unit);

		expect(result).toEqual(expectedResult);
	});

	it.each<[string, FieldUnit]>([
		["abc", "amount"],
		["1.5X", "amount"],
		["20%", "amount"],
		["$1B", "amount"],
		["1,5", "amount"],
		["0,500", "amount"],
		["1..5", "amount"],
		["-", "amount"],
		["1B", "ratio"],
	])("should refuse %j when the unit is %s", (text, unit) => {
		const expectedResult: DraftReading = {
			valid: false,
			min: true,
			max: false,
		};

		const result = readDraft({ min: text, max: null }, OPEN, unit);

		expect(result).toEqual(expectedResult);
	});

	it("should open an end when the reader clears its text", () => {
		const range: Range = { min: 1e9, max: 10e9 };

		const expectedResult: DraftReading = {
			valid: true,
			range: { min: null, max: 10e9 },
		};

		const result = readDraft({ min: "", max: null }, range, "amount");

		expect(result).toEqual(expectedResult);
	});

	it("should refuse only the maximum when only its text names no number", () => {
		const expectedResult: DraftReading = {
			valid: false,
			min: false,
			max: true,
		};

		const result = readDraft({ min: "1B", max: "abc" }, OPEN, "amount");

		expect(result).toEqual(expectedResult);
	});

	it("should keep the exact bound of an end when the reader did not edit it", () => {
		const range: Range = { min: 1_234_567_891, max: null };

		const expectedResult: DraftReading = {
			valid: true,
			range: { min: 1_234_567_891, max: 2e9 },
		};

		const result = readDraft({ min: null, max: "2B" }, range, "amount");

		expect(result).toEqual(expectedResult);
	});

	it("should give the range in force when the reader edited no end", () => {
		const range: Range = { min: 0.1, max: 0.2 };

		const expectedResult: DraftReading = { valid: true, range };

		const result = readDraft(UNEDITED, range, "ratio");

		expect(result).toEqual(expectedResult);
	});
});

describe("boundText", () => {
	it.each<[number | null, FieldUnit, string]>([
		[null, "amount", ""],
		[1_234_000_000, "amount", "1.234B"],
		[-500e6, "amount", "−500M"],
		[0, "amount", "0"],
		[0.2, "ratio", "20%"],
		[-0.0255, "ratio", "−2.55%"],
		[-1e-9, "ratio", "0%"],
	])("should write %j when the unit is %s", (bound, unit, expectedResult) => {
		const result = boundText(bound, unit);

		expect(result).toBe(expectedResult);
	});
});
