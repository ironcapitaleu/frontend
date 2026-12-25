import { describe, expect, it } from "vitest";

import { parseScreenSettings, type ScreenSettings } from "./screenSettings";

const settings: ScreenSettings = {
	filters: {
		search: "bank",
		ranges: { netMarginTtm: { min: 0.2, max: null } },
	},
	sort: { field: "revenueTtm", direction: "desc" },
	columns: ["revenueTtm", "netMarginTtm"],
	includeStoppedFilers: false,
};

const withRanges = (ranges: unknown) => ({
	...settings,
	filters: { search: "", ranges },
});

describe("parseScreenSettings", () => {
	it("should return equal settings when they went through JSON", () => {
		const expectedResult = settings;

		const result = parseScreenSettings(JSON.parse(JSON.stringify(settings)));

		expect(result).toEqual(expectedResult);
	});

	it("should accept the settings when the rows are sorted by name", () => {
		const expectedResult: ScreenSettings = {
			...settings,
			sort: { field: "name", direction: "asc" },
		};

		const result = parseScreenSettings(expectedResult);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["the value is null", null],
		["the value is a text", "settings"],
		["the filters are missing", { ...settings, filters: undefined }],
		[
			"the search is no text",
			{ ...settings, filters: { search: 1, ranges: {} } },
		],
		["the ranges are a list", withRanges([])],
		[
			"a filter has an unknown field",
			withRanges({ profit: { min: 1, max: 2 } }),
		],
		["a range is null", withRanges({ equity: null })],
		["a lower bound is a text", withRanges({ equity: { min: "1", max: 2 } })],
		["an upper bound is missing", withRanges({ equity: { min: 1 } })],
		[
			"a bound is not finite",
			withRanges({ equity: { min: 1, max: Infinity } }),
		],
		["the sort is missing", { ...settings, sort: undefined }],
		[
			"the sort field is unknown",
			{ ...settings, sort: { field: "x", direction: "asc" } },
		],
		[
			"the sort direction is unknown",
			{ ...settings, sort: { field: "name", direction: "up" } },
		],
		["the columns are no list", { ...settings, columns: "revenueTtm" }],
		["a column is unknown", { ...settings, columns: ["revenueTtm", "x"] }],
		["the settings have an unknown part", { ...settings, currency: "USD" }],
		[
			"the filters have an unknown part",
			{ ...settings, filters: { ...settings.filters, industry: "banks" } },
		],
		[
			"the sort has an unknown part",
			{ ...settings, sort: { ...settings.sort, second: "name" } },
		],
		[
			"a range has an unknown part",
			withRanges({ equity: { min: 1, max: 2, exclude: true } }),
		],
		["the switch is no boolean", { ...settings, includeStoppedFilers: "no" }],
	])("should return null when %s", (_case, value) => {
		const expectedResult = null;

		const result = parseScreenSettings(value);

		expect(result).toBe(expectedResult);
	});
});
