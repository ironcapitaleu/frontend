import { describe, expect, it } from "vitest";

import {
	GOLD_SCREENER_ROWS,
	makeScreenerRow,
} from "@/test/fixtures/screener/screener-rows";

import {
	percentLower,
	placeIn,
	type Standing,
	standingsOf,
} from "./CompanyPreview.logic";
import { MISSING, MISSING_INK } from "./format";
import { EMPTY_FILTERS, type FilterState } from "./screener.logic";

const apple = GOLD_SCREENER_ROWS[0];

/** Companies with the revenues `values`, in billions. */
function withRevenues(...values: (number | null)[]) {
	return values.map((value, index) =>
		makeScreenerRow({
			cik: String(index),
			revenueTtm: value === null ? null : value * 1e9,
		}),
	);
}

/** The standing on revenue of `row` among `companies`. */
function revenueOf(
	row: ReturnType<typeof makeScreenerRow>,
	companies = [row],
	filters: FilterState = EMPTY_FILTERS,
): Standing {
	return standingsOf(row, companies, filters)[0];
}

describe("percentLower", () => {
	it.each([
		["half of them sit lower", [1, 2, 3, 4], 3, 50],
		["none sits lower", [1, 2], 1, 0],
		["an equal value does not count as lower", [2, 2, 1, 5], 2, 25],
		["a company without the figure does not count", [1, null, 3, null], 3, 50],
		["it is not whole", [1, 2, 3], 3, 66],
		["it is whole", Array.from({ length: 100 }, (_, i) => i), 29, 29],
		["no company reports the figure", [null, null], 3, null],
	])(
		"should return the percentage when %s",
		(_case, revenues, value, percentage) => {
			const companies = withRevenues(...revenues);

			const expectedResult = percentage;

			const result = percentLower(companies, "revenueTtm", value * 1e9);

			expect(result).toBe(expectedResult);
		},
	);
});

describe("standingsOf", () => {
	it("should list the default columns in the order of the table when given a row", () => {
		const expectedResult = [
			"Revenue",
			"Revenue growth",
			"Gross margin",
			"Operating margin",
			"Net margin",
			"Free cash flow",
			"FCF margin",
			"Net debt",
			"Common shares, 1Y change",
		];

		const result = standingsOf(apple, GOLD_SCREENER_ROWS, EMPTY_FILTERS).map(
			({ label }) => label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should write an amount with the symbol of the row's currency when the row reports in euros", () => {
		const row = makeScreenerRow({ currency: "EUR", revenueTtm: 5e9 });

		const expectedResult = "€5.0B";

		const result = revenueOf(row).text;

		expect(result).toBe(expectedResult);
	});

	it("should compare an amount with the companies in the same currency when the row reports in euros", () => {
		const row = makeScreenerRow({ cik: "e", currency: "EUR", revenueTtm: 5 });
		const smaller = { ...row, cik: "f", revenueTtm: 4 };
		const dollars = withRevenues(1, 2, 3);

		const expectedResult = "50% sit lower";

		const result = revenueOf(row, [row, smaller, ...dollars]).note;

		expect(result).toBe(expectedResult);
	});

	it("should say that no other company in the currency reports the figure when the row stands alone in it", () => {
		const row = makeScreenerRow({ cik: "e", currency: "EUR", revenueTtm: 5 });

		const expectedResult = "No other active EUR company reports it";

		const result = revenueOf(row, [row, ...withRevenues(1, 2)]).note;

		expect(result).toBe(expectedResult);
	});

	it("should say that no other company in the currency reports the figure when the only one lacks it", () => {
		const row = makeScreenerRow({ cik: "e", currency: "EUR", revenueTtm: 5 });
		const other = { ...row, cik: "f", revenueTtm: null };

		const expectedResult = "No other active EUR company reports it";

		const result = revenueOf(row, [row, other]).note;

		expect(result).toBe(expectedResult);
	});

	it("should write a ratio as the table does when the company reports it", () => {
		const row = makeScreenerRow({ revenueGrowthTtm: 0.151 });

		const expectedResult = "+15.1%";

		const result = standingsOf(row, [row], EMPTY_FILTERS)[1].text;

		expect(result).toBe(expectedResult);
	});

	it("should say how many companies sit lower when the company has a value", () => {
		const companies = withRevenues(1, 2, 3);

		const expectedResult = "66% sit lower";

		const result = revenueOf(companies[2], companies).note;

		expect(result).toBe(expectedResult);
	});

	it("should write a dimmed dash and a note when the company has no value", () => {
		const row = makeScreenerRow();

		const expectedResult: Standing = {
			field: "revenueTtm",
			label: "Revenue",
			text: MISSING,
			ink: MISSING_INK,
			note: "No value",
			filter: null,
		};

		const result = revenueOf(row);

		expect(result).toEqual(expectedResult);
	});

	it("should say that no active company reports the figure when none has a value", () => {
		const row = makeScreenerRow({ revenueTtm: 1e9 });

		const expectedResult = "No active company reports it";

		const result = revenueOf(row, []).note;

		expect(result).toBe(expectedResult);
	});

	it("should name the range when the figure has an active filter", () => {
		const filters = {
			...EMPTY_FILTERS,
			ranges: { revenueTtm: { min: 1e9, max: null } },
		};

		const expectedResult = "≥ 1B";

		const result = revenueOf(apple, [apple], filters).filter;

		expect(result).toBe(expectedResult);
	});
});

describe("placeIn", () => {
	const results = withRevenues(1, 2, 3);

	it.each([
		["the first company", "0", { position: 1, previous: "2", next: "1" }],
		["a company in the middle", "1", { position: 2, previous: "0", next: "2" }],
		["the last company", "2", { position: 3, previous: "1", next: "0" }],
	])(
		"should return the place and the companies beside it when given %s",
		(_case, cik, place) => {
			const expectedResult = { ...place, total: 3 };

			const found = placeIn(results, cik);
			const result = {
				...found,
				previous: found?.previous.cik,
				next: found?.next.cik,
			};

			expect(result).toEqual(expectedResult);
		},
	);

	it("should return null when the results do not hold the company", () => {
		const expectedResult = null;

		const result = placeIn(results, "9");

		expect(result).toBe(expectedResult);
	});
});
