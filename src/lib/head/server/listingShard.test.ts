import { describe, expect, it } from "vitest";

import { LISTING_SHARDS, shardOf } from "./listingShard";

describe("shardOf", () => {
	it("should name a shard of the build when the symbol is a CIK", () => {
		const expectedResult = true;

		const shard = shardOf("0000320193");
		const result =
			Number.isInteger(shard) && shard >= 0 && shard < LISTING_SHARDS;

		expect(result).toBe(expectedResult);
	});

	it("should spread symbols over all shards when there are many of them", () => {
		const symbols = Array.from({ length: 5000 }, (_, index) =>
			`${index}`.padStart(10, "0"),
		);

		const expectedResult = LISTING_SHARDS;

		const result = new Set(symbols.map(shardOf)).size;

		expect(result).toBe(expectedResult);
	});
});
