import { describe, expect, it } from "vitest";

import { balanceShards, storyCount } from "./balanceShards";

describe("balanceShards", () => {
	it("should put the heaviest file alone when it outweighs the rest", () => {
		const files = [
			{ path: "a", weight: 1 },
			{ path: "big", weight: 10 },
			{ path: "c", weight: 1 },
		];

		const expectedResult = [[1], [0, 2]];

		const result = balanceShards(files, 2);

		expect(result).toEqual(expectedResult);
	});

	it("should give each shard about the same weight when files differ in weight", () => {
		const files = [8, 7, 6, 5, 4].map((weight) => ({
			path: `f${weight}`,
			weight,
		}));

		const expectedResult = [[0], [1, 4], [2, 3]];

		const result = balanceShards(files, 3);

		expect(result).toEqual(expectedResult);
	});

	it("should spread files without stories when every weight is 0", () => {
		const files = ["a", "b", "c", "d"].map((path) => ({ path, weight: 0 }));

		const expectedResult = [
			[0, 2],
			[1, 3],
		];

		const result = balanceShards(files, 2);

		expect(result).toEqual(expectedResult);
	});

	it("should order files of the same weight by path when weights tie", () => {
		const files = [
			{ path: "b", weight: 3 },
			{ path: "a", weight: 3 },
		];

		const expectedResult = [[1], [0]];

		const result = balanceShards(files, 2);

		expect(result).toEqual(expectedResult);
	});

	it("should place every file in exactly one shard when the files outnumber the shards", () => {
		const files = Array.from({ length: 10 }, (_, index) => ({
			path: `f${index}`,
			weight: index % 4,
		}));

		const expectedResult = Array.from({ length: 10 }, (_, index) => index);

		const result = balanceShards(files, 3)
			.flat()
			.sort((a, b) => a - b);

		expect(result).toEqual(expectedResult);
	});
});

describe("storyCount", () => {
	it("should count each top-level exported const when the file holds stories", () => {
		const source = [
			"const meta = {};",
			"export default meta;",
			"export const First: Story = {};",
			"export const Second = statementStory();",
			"\texport const Nested = 1;",
		].join("\n");

		const expectedResult = 2;

		const result = storyCount(source);

		expect(result).toBe(expectedResult);
	});

	it("should return 0 when the file holds no story", () => {
		const expectedResult = 0;

		const result = storyCount("const helper = 1;\n");

		expect(result).toBe(expectedResult);
	});
});
