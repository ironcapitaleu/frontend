import { describe, expect, it } from "vitest";

import { MIN_BAR, ratioHistory } from "./ratioHistory";

describe("ratioHistory", () => {
	it("should draw every bar above when no value is below zero", () => {
		const values = [1, 2, 4];

		const expectedResult = {
			above: 1,
			bars: [
				{ side: "above", height: 0.25 },
				{ side: "above", height: 0.5 },
				{ side: "above", height: 1 },
			],
		};

		const result = ratioHistory(values);

		expect(result).toEqual(expectedResult);
	});

	it("should draw every bar below a zero line at the top when every value is below zero", () => {
		const values = [-1, -4];

		const expectedResult = {
			above: 0,
			bars: [
				{ side: "below", height: 0.25 },
				{ side: "below", height: 1 },
			],
		};

		const result = ratioHistory(values);

		expect(result).toEqual(expectedResult);
	});

	it("should share one scale between both sides when the values change sign", () => {
		const values = [-1, 3];

		const expectedResult = {
			above: 0.75,
			bars: [
				{ side: "below", height: 0.25 },
				{ side: "above", height: 0.75 },
			],
		};

		const result = ratioHistory(values);

		expect(result).toEqual(expectedResult);
	});

	it("should keep room below the zero line when the value below zero is tiny next to the others", () => {
		const values = [-1, 1_000_000];

		const expectedResult = {
			above: 1 - MIN_BAR,
			bars: [
				{ side: "below", height: MIN_BAR },
				{ side: "above", height: 1 - MIN_BAR },
			],
		};

		const result = ratioHistory(values);

		expect(result).toEqual(expectedResult);
	});

	it("should keep room above the zero line when the value above zero is tiny next to the others", () => {
		const values = [1, -1_000_000];

		const expectedResult = {
			above: MIN_BAR,
			bars: [
				{ side: "above", height: MIN_BAR },
				{ side: "below", height: 1 - MIN_BAR },
			],
		};

		const result = ratioHistory(values);

		expect(result).toEqual(expectedResult);
	});

	it("should draw no bar when a value is missing", () => {
		const values = [null, 2];

		const expectedResult = [null, { side: "above", height: 1 }];

		const result = ratioHistory(values).bars;

		expect(result).toEqual(expectedResult);
	});

	it("should give a bar of no height when a value is zero", () => {
		const values = [0, 2];

		const expectedResult = { side: "above", height: 0 };

		const result = ratioHistory(values).bars[0];

		expect(result).toEqual(expectedResult);
	});

	it("should draw no bar with a height when every value is zero or missing", () => {
		const values = [0, null];

		const expectedResult = {
			above: 1,
			bars: [{ side: "above", height: 0 }, null],
		};

		const result = ratioHistory(values);

		expect(result).toEqual(expectedResult);
	});
});
