import { describe, expect, it } from "vitest";

import {
	GOLD_SCREENER_ROWS,
	makeScreenerRow,
} from "@/test/fixtures/screener/screener-rows";
import type { ScreenerRow } from "@/lib/screener/source";

import {
	type KeyFigure,
	keyFigures,
	type MatchReason,
	whyItMatched,
} from "./CompanyPreview.logic";
import { MISSING, MISSING_INK } from "./format";
import {
	EMPTY_FILTERS,
	type FilterState,
	type NumericRowField,
} from "./screener.logic";

const apple = GOLD_SCREENER_ROWS[0];

/** The key figure of `field` in `row`. */
function figureOf(row: ScreenerRow, field: NumericRowField): KeyFigure {
	const figure = keyFigures(row).find((candidate) => candidate.field === field);
	if (figure === undefined) throw new Error(`No key figure for ${field}`);
	return figure;
}

/** {@link EMPTY_FILTERS} with `overrides` on top. */
function withFilters(overrides: Partial<FilterState>): FilterState {
	return { ...EMPTY_FILTERS, ...overrides };
}

describe("keyFigures", () => {
	it("should list the 15 gold columns in the order of the table when given a row", () => {
		const row = apple;

		const expectedResult = [
			"Revenue",
			"Revenue growth",
			"Net income",
			"Gross margin",
			"Operating margin",
			"Net margin",
			"Free cash flow",
			"FCF margin",
			"R&D share",
			"Cash and investments",
			"Long-term debt",
			"Net debt",
			"Equity",
			"Common shares outstanding",
			"Common shares, 1Y change",
		];

		const result = keyFigures(row).map((figure) => figure.label);

		expect(result).toEqual(expectedResult);
	});

	it("should write each figure in its unit when the row is a gold company", () => {
		const row = apple;

		const expectedResult = [
			"$478.8B",
			"+15.1%",
			"$132.2B",
			"48.8%",
			"33.0%",
			"27.6%",
			"$136.1B",
			"28.4%",
			"9.6%",
			"$56.7B",
			"$68.2B",
			"$11.5B",
			"$112.1B",
			"14.53B",
			"−1.6%",
		];

		const result = keyFigures(row).map((figure) => figure.text);

		expect(result).toEqual(expectedResult);
	});

	it("should write an amount with the symbol of the row's currency when the row reports in euros", () => {
		const row = makeScreenerRow({ currency: "EUR", revenueTtm: 750e6 });

		const expectedResult = "€750.0M";

		const result = figureOf(row, "revenueTtm").text;

		expect(result).toBe(expectedResult);
	});

	it("should write a negative amount with a true minus when the value is a loss", () => {
		const row = makeScreenerRow({ freeCashFlowTtm: -46.9e9 });

		const expectedResult = "−$46.9B";

		const result = figureOf(row, "freeCashFlowTtm").text;

		expect(result).toBe(expectedResult);
	});

	it("should write a dash in dimmed ink for every figure when the row has no values", () => {
		const row = makeScreenerRow();

		const expectedResult = Array.from({ length: 15 }, () => ({
			text: MISSING,
			ink: MISSING_INK,
		}));

		const result = keyFigures(row).map(({ text, ink }) => ({ text, ink }));

		expect(result).toEqual(expectedResult);
	});

	it("should color only revenue growth and free cash flow when the row is a gold company", () => {
		const row = apple;

		const expectedResult = ["revenueGrowthTtm", "freeCashFlowTtm"];

		const result = keyFigures(row)
			.filter((figure) => figure.ink !== null)
			.map((figure) => figure.field);

		expect(result).toEqual(expectedResult);
	});

	it("should give free cash flow the negative ink when it is a loss", () => {
		const row = makeScreenerRow({ freeCashFlowTtm: -1e9 });

		const expectedResult = "text-negative";

		const result = figureOf(row, "freeCashFlowTtm").ink;

		expect(result).toBe(expectedResult);
	});

	it("should mute revenue growth as the table does when it is flat", () => {
		const row = makeScreenerRow({ revenueGrowthTtm: 0.0004 });

		const expectedResult = "text-muted-foreground";

		const result = figureOf(row, "revenueGrowthTtm").ink;

		expect(result).toBe(expectedResult);
	});

	it("should keep the foreground ink for net debt and the change in shares when both are negative", () => {
		const row = makeScreenerRow({ netDebt: -5e9, sharesChange1y: -0.02 });

		const expectedResult = [null, null];

		const result = [
			figureOf(row, "netDebt").ink,
			figureOf(row, "sharesChange1y").ink,
		];

		expect(result).toEqual(expectedResult);
	});
});

describe("whyItMatched", () => {
	it("should return no line when no filter is active", () => {
		const filters = EMPTY_FILTERS;

		const expectedResult: MatchReason[] = [];

		const result = whyItMatched(apple, filters);

		expect(result).toEqual(expectedResult);
	});

	it("should name the value of the company and the bound when a ratio filter is active", () => {
		const filters = withFilters({
			ranges: { operatingMarginTtm: { min: 0.3, max: null } },
		});

		const expectedResult: MatchReason[] = [
			{ label: "Operating margin", value: "33.0%", bound: "≥ 30%" },
		];

		const result = whyItMatched(apple, filters);

		expect(result).toEqual(expectedResult);
	});

	it("should write the value with its currency and the bound without one when an amount filter is active", () => {
		const filters = withFilters({
			ranges: { netDebt: { min: null, max: 20e9 } },
		});

		const expectedResult: MatchReason[] = [
			{ label: "Net debt", value: "$11.5B", bound: "≤ 20B" },
		];

		const result = whyItMatched(apple, filters);

		expect(result).toEqual(expectedResult);
	});

	it("should list the lines in the order of the filter chips when several filters are active", () => {
		const filters = withFilters({
			ranges: {
				sharesChange1y: { min: null, max: 0 },
				revenueTtm: { min: 1e9, max: null },
			},
			search: "aap",
		});

		const expectedResult = ["Ticker", "Revenue", "Common shares, 1Y change"];

		const result = whyItMatched(apple, filters).map((line) => line.label);

		expect(result).toEqual(expectedResult);
	});

	it("should name the ticker when the ticker holds the search text", () => {
		const filters = withFilters({ search: " aap " });

		const expectedResult: MatchReason[] = [
			{ label: "Ticker", value: "AAPL", bound: "contains “aap”" },
		];

		const result = whyItMatched(apple, filters);

		expect(result).toEqual(expectedResult);
	});

	it("should name the ticker when the search writes a share class with a dot", () => {
		const row = makeScreenerRow({ ticker: "BRK-B" });
		const filters = withFilters({ search: "brk.b" });

		const expectedResult = "Ticker";

		const result = whyItMatched(row, filters)[0].label;

		expect(result).toBe(expectedResult);
	});

	it("should name the company when only the name holds the search text", () => {
		const filters = withFilters({ search: "inc" });

		const expectedResult: MatchReason[] = [
			{ label: "Name", value: "APPLE INC.", bound: "contains “inc”" },
		];

		const result = whyItMatched(apple, filters);

		expect(result).toEqual(expectedResult);
	});

	it("should name the company when the row has no ticker", () => {
		const row = makeScreenerRow({ ticker: null, name: "ACME CORP" });
		const filters = withFilters({ search: "acme" });

		const expectedResult = "ACME CORP";

		const result = whyItMatched(row, filters)[0].value;

		expect(result).toBe(expectedResult);
	});

	it("should write a dash when the company has no value for an active filter", () => {
		const row = makeScreenerRow();
		const filters = withFilters({
			ranges: { grossMarginTtm: { min: 0.4, max: null } },
		});

		const expectedResult = MISSING;

		const result = whyItMatched(row, filters)[0].value;

		expect(result).toBe(expectedResult);
	});
});
