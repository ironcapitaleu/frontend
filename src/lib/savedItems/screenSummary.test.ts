import { describe, expect, it } from "vitest";

import { EMPTY_FILTERS } from "../../components/screener/screener.logic";
import { fakeScreenSettings } from "../../test/fixtures/savedItems/settings";
import { GOLD_SCREENER_ROWS } from "../../test/fixtures/screener/screener-rows";
import { countScreenCompanies, describeScreen } from "./screenSummary";

const withFilters = (filters: Partial<typeof fakeScreenSettings.filters>) => ({
	...fakeScreenSettings,
	filters: { ...EMPTY_FILTERS, ...filters },
});

describe("describeScreen", () => {
	it.each([
		[
			"two ranges have a lower end",
			fakeScreenSettings,
			"Revenue growth at least 10% · Net margin at least 20%",
		],
		[
			"the name of a filter holds a comma",
			withFilters({
				ranges: {
					netMarginTtm: { min: 0.2, max: null },
					sharesChange1y: { min: null, max: 0 },
				},
			}),
			"Net margin at least 20% · Common shares, 1Y change at most 0%",
		],
		[
			"a range has an upper end",
			withFilters({ ranges: { netDebt: { min: null, max: 0 } } }),
			"Net debt at most 0",
		],
		[
			"a range has two ends",
			withFilters({ ranges: { revenueTtm: { min: 1e9, max: 1e10 } } }),
			"Revenue 1B to 10B",
		],
		[
			"the search has a text",
			withFilters({ search: " bank " }),
			"Search “bank”",
		],
		[
			"the screen shows companies that stopped filing",
			{ ...withFilters({}), includeStoppedFilers: true },
			"With companies that stopped filing",
		],
		["nothing filters", withFilters({}), "No filters"],
	])("should say what the screen shows when %s", (_, settings, expected) => {
		const expectedResult = expected;

		const result = describeScreen(settings);

		expect(result).toBe(expectedResult);
	});
});

describe("countScreenCompanies", () => {
	const [first, second, third] = GOLD_SCREENER_ROWS;
	const rows = [
		{ ...first, netDebt: 5 },
		{ ...second, netDebt: 5, active: false },
		{ ...third, netDebt: 50 },
	];
	const smallDebt = withFilters({
		ranges: { netDebt: { min: null, max: 10 } },
	});

	it.each([
		["leaves out", false, 1],
		["includes", true, 2],
	])(
		"should count the matches when the screen %s companies that stopped filing",
		(_, includeStoppedFilers, expected) => {
			const expectedResult = expected;

			const result = countScreenCompanies(
				{ ...smallDebt, includeStoppedFilers },
				rows,
			);

			expect(result).toBe(expectedResult);
		},
	);
});
