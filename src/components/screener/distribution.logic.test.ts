import { describe, expect, it } from "vitest";

import { makeScreenerRow } from "@/test/fixtures/screener/screener-rows";

import {
	barCount,
	countBars,
	dragTo,
	endToDrag,
	positionOf,
	ticksOf,
} from "./distribution.logic";
import { FIELD_ORDER, type Range } from "./screener.logic";

const OPEN: Range = { min: null, max: null };

/** The bars of the operating margin that hold a company, as `[bar, companies]`. */
function filledMarginBars(margins: readonly (number | null)[]): number[][] {
	const rows = margins.map((operatingMarginTtm) =>
		makeScreenerRow({ operatingMarginTtm }),
	);
	return countBars(rows, "operatingMarginTtm").flatMap((companies, bar) =>
		companies === 0 ? [] : [[bar, companies]],
	);
}

describe("countBars", () => {
	it("should count a value in the bar above when it equals an edge", () => {
		const expectedResult = [[15, 2]];

		const result = filledMarginBars([0.2, 0.249]);

		expect(result).toEqual(expectedResult);
	});

	it("should count a value in the first or the last bar when it is beyond the scale", () => {
		const expectedResult = [
			[0, 1],
			[21, 1],
		];

		const result = filledMarginBars([-40, 7]);

		expect(result).toEqual(expectedResult);
	});

	it("should count no bar when a value is missing", () => {
		const expectedResult: number[][] = [];

		const result = filledMarginBars([null]);

		expect(result).toEqual(expectedResult);
	});
});

describe("positionOf", () => {
	it("should put zero on the same edge as a drag to it when the scale is signed", () => {
		const expectedResult: Range = { min: 0, max: null };

		const position = positionOf("netDebt", 0);
		const result = dragTo("netDebt", OPEN, "min", position);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		{ field: "operatingMarginTtm", values: [-0.3, 0, 0.07, 0.31] },
		{ field: "netDebt", values: [-2e9, 0, 4e6, 1.5e9] },
		{ field: "revenueTtm", values: [1.5e6, 3e6, 4e8, 6e10] },
	] as const)(
		"should rise with the value when the values of $field are on the scale",
		({ field, values }) => {
			const expectedResult = true;

			const positions = values.map((value) => positionOf(field, value));
			const result = positions.every(
				(position, index) => index === 0 || position > positions[index - 1],
			);

			expect(result).toBe(expectedResult);
		},
	);

	it("should put a value in the middle of the first bar when it is below the scale", () => {
		const expectedResult = 0.5 / barCount("revenueTtm");

		const result = positionOf("revenueTtm", 1000);

		expect(result).toBe(expectedResult);
	});

	it("should put a value in the middle of the last bar when it is beyond the scale", () => {
		const bars = barCount("revenueTtm");

		const expectedResult = (bars - 0.5) / bars;

		const result = positionOf("revenueTtm", 6e11);

		expect(result).toBe(expectedResult);
	});
});

describe("endToDrag", () => {
	it.each([
		{ field: "operatingMarginTtm", range: OPEN, at: 0.9, end: "min" },
		{ field: "netDebt", range: OPEN, at: 0.1, end: "max" },
		{
			field: "operatingMarginTtm",
			range: { min: 0, max: 0.2 },
			at: 0.75,
			end: "max",
		},
		{
			field: "operatingMarginTtm",
			range: { min: 0, max: 0.2 },
			at: 0.4,
			end: "min",
		},
		{
			field: "operatingMarginTtm",
			range: { min: 0, max: null },
			at: 0.95,
			end: "max",
		},
		{
			field: "operatingMarginTtm",
			range: { min: 0.2, max: 0.2 },
			at: 1,
			end: "max",
		},
		{
			field: "revenueTtm",
			range: { min: 2e11, max: 5e11 },
			at: 0,
			end: "min",
		},
		{
			field: "revenueTtm",
			range: { min: 2e11, max: 5e11 },
			at: 1,
			end: "max",
		},
	] as const)(
		"should move the $end of $field when the range is $range and the press is at $at",
		({ field, range, at, end }) => {
			const expectedResult = end;

			const result = endToDrag(field, range, at);

			expect(result).toBe(expectedResult);
		},
	);
});

describe("dragTo", () => {
	it("should snap to the nearest edge when the pointer is between two edges", () => {
		const position = positionOf("operatingMarginTtm", 0.21);

		const expectedResult: Range = { min: 0.2, max: null };

		const result = dragTo("operatingMarginTtm", OPEN, "min", position);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		{ end: "min", position: 0, range: { min: 0.1, max: 0.3 } },
		{ end: "max", position: 1, range: { min: 0.1, max: 0.3 } },
	] as const)(
		"should open the $end when the reader drags it to its side of the scale",
		({ end, position, range }) => {
			const expectedResult: Range = { ...range, [end]: null };

			const result = dragTo("operatingMarginTtm", range, end, position);

			expect(result).toEqual(expectedResult);
		},
	);

	it.each([
		{ end: "min", position: 1, expectedResult: { min: 0.25, max: 0.3 } },
		{ end: "max", position: 0, expectedResult: { min: 0.1, max: 0.15 } },
	] as const)(
		"should stop the $end one edge before the other end when the reader drags past it",
		({ end, position, expectedResult }) => {
			const range: Range = { min: 0.1, max: 0.3 };

			const result = dragTo("operatingMarginTtm", range, end, position);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should set the lowest edge when the reader drags the maximum of an open range to the left end", () => {
		const expectedResult: Range = { min: null, max: -1e10 };

		const result = dragTo("netDebt", OPEN, "max", 0);

		expect(result).toEqual(expectedResult);
	});

	it("should open the minimum when no edge is below the maximum", () => {
		const range: Range = { min: -0.7, max: -0.6 };

		const expectedResult: Range = { min: null, max: -0.6 };

		const result = dragTo("operatingMarginTtm", range, "min", 0.5);

		expect(result).toEqual(expectedResult);
	});

	it("should keep a typed bound when the press is on it", () => {
		const range: Range = { min: 0.23, max: null };
		const position = positionOf("operatingMarginTtm", 0.23);

		const expectedResult = range;

		const result = dragTo("operatingMarginTtm", range, "min", position);

		expect(result).toEqual(expectedResult);
	});

	it("should open the maximum when it is beyond the scale and the reader drags it to the right end", () => {
		const range: Range = { min: 0.1, max: 0.6 };

		const expectedResult: Range = { min: 0.1, max: null };

		const result = dragTo("operatingMarginTtm", range, "max", 1);

		expect(result).toEqual(expectedResult);
	});
});

describe("ticksOf", () => {
	it.each(FIELD_ORDER)(
		"should name values under the bars when the field is %s",
		(field) => {
			const expectedResult = true;

			const result = ticksOf(field).length > 0;

			expect(result).toBe(expectedResult);
		},
	);
});
