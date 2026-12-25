import { describe, expect, it } from "vitest";

import { letterGroups } from "./letterGroups";

/** The groups of companies with `names`, each as its id and its names. */
function groupsOf(names: string[]) {
	return letterGroups(
		names.map((name) => ({ cik: name, name, tickers: ["A"] })),
	).map(({ id, listings }) => [id, listings.map(({ name }) => name)]);
}

describe("letterGroups", () => {
	it("should sort the letters and the names when the list is in another order", () => {
		const expectedResult = [
			["a", ["Alphabet", "APPLE", "Astronics"]],
			["m", ["META"]],
		];

		const result = groupsOf(["META", "Astronics", "APPLE", "Alphabet"]);

		expect(result).toEqual(expectedResult);
	});

	it("should put a name last when it starts with no letter", () => {
		const expectedResult = [
			["z", ["ZOETIS"]],
			["0-9", ["1ST SOURCE", "3M"]],
		];

		const result = groupsOf(["3M", "ZOETIS", "1ST SOURCE"]);

		expect(result).toEqual(expectedResult);
	});

	it("should have no group when the list is empty", () => {
		const expectedResult: unknown[] = [];

		const result = groupsOf([]);

		expect(result).toEqual(expectedResult);
	});
});
