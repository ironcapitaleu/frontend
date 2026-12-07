import { describe, expect, it } from "vitest";

import { rangeBetween, rangeSlots, slotAt } from "./periodRange";

const PERIODS = ["2025-03-31", "2025-06-30", "2025-09-30", "2025-12-31"].map(
	(end, index) => ({ label: `Q${index + 1}`, end }),
);

describe("rangeBetween", () => {
	it("should give the earlier period first when the reach lies before the anchor", () => {
		const expectedResult = { from: "2025-06-30", to: "2025-12-31" };

		const result = rangeBetween(PERIODS, 3, 1);

		expect(result).toEqual(expectedResult);
	});

	it("should give null when the anchor and the reach are the same period", () => {
		const result = rangeBetween(PERIODS, 2, 2);

		expect(result).toBeNull();
	});

	it("should give null when the reach lies past the last period", () => {
		const result = rangeBetween(PERIODS, 0, 4);

		expect(result).toBeNull();
	});
});

describe("rangeSlots", () => {
	it("should give the places of the ends when the periods hold the range", () => {
		const expectedResult = { first: 1, last: 3 };

		const result = rangeSlots(PERIODS, {
			from: "2025-06-30",
			to: "2025-12-31",
		});

		expect(result).toEqual(expectedResult);
	});

	it("should give null when the periods lack an end of the range", () => {
		const result = rangeSlots(PERIODS, {
			from: "2024-12-31",
			to: "2025-12-31",
		});

		expect(result).toBeNull();
	});

	it("should give null when there is no range", () => {
		const result = rangeSlots(PERIODS, null);

		expect(result).toBeNull();
	});
});

describe("slotAt", () => {
	it("should give the period whose slot holds the point when the point lies inside the plot", () => {
		const result = slotAt(125, 50, 30, 4);

		expect(result).toBe(2);
	});

	it("should give the first period when the point lies left of the first slot", () => {
		const result = slotAt(10, 50, 30, 4);

		expect(result).toBe(0);
	});

	it("should give the last period when the point lies right of the last slot", () => {
		const result = slotAt(900, 50, 30, 4);

		expect(result).toBe(3);
	});
});
