import { describe, expect, it } from "vitest";

import { nextColumnSort, sortByNullable } from "./sortByNullable";

interface Row {
	readonly name: string;
	readonly value: number | null;
}

const readValue = (row: Row) => row.value;
const names = (rows: readonly Row[]) => rows.map(({ name }) => name);

describe("sortByNullable", () => {
	it("should sort ascending with a missing number last when the direction is asc", () => {
		const rows: Row[] = [
			{ name: "none", value: null },
			{ name: "high", value: 3 },
			{ name: "low", value: 1 },
		];
		const expectedResult = ["low", "high", "none"];

		const result = names(sortByNullable(rows, readValue, "asc"));

		expect(result).toEqual(expectedResult);
	});

	it("should sort descending with a missing number last when the direction is desc", () => {
		const rows: Row[] = [
			{ name: "none", value: null },
			{ name: "low", value: 1 },
			{ name: "high", value: 3 },
		];
		const expectedResult = ["high", "low", "none"];

		const result = names(sortByNullable(rows, readValue, "desc"));

		expect(result).toEqual(expectedResult);
	});

	it("should keep the input order when the numbers are equal", () => {
		const rows: Row[] = [
			{ name: "first", value: 2 },
			{ name: "second", value: 2 },
			{ name: "third", value: 2 },
		];
		const expectedResult = ["first", "second", "third"];

		const result = names(sortByNullable(rows, readValue, "desc"));

		expect(result).toEqual(expectedResult);
	});

	it("should leave the input unchanged when it sorts", () => {
		const rows: Row[] = [
			{ name: "low", value: 1 },
			{ name: "high", value: 3 },
		];
		const expectedResult = ["low", "high"];

		sortByNullable(rows, readValue, "desc");

		expect(names(rows)).toEqual(expectedResult);
	});
});

describe("nextColumnSort", () => {
	it("should sort descending when the reader presses a new column", () => {
		const expectedResult = { field: "margin", direction: "desc" };

		const result = nextColumnSort(
			{ field: "revenue", direction: "desc" },
			"margin",
		);

		expect(result).toEqual(expectedResult);
	});

	it("should sort ascending when the reader presses the descending column again", () => {
		const expectedResult = { field: "margin", direction: "asc" };

		const result = nextColumnSort(
			{ field: "margin", direction: "desc" },
			"margin",
		);

		expect(result).toEqual(expectedResult);
	});

	it("should remove the sort when the reader presses the ascending column again", () => {
		const expectedResult = null;

		const result = nextColumnSort(
			{ field: "margin", direction: "asc" },
			"margin",
		);

		expect(result).toBe(expectedResult);
	});
});
