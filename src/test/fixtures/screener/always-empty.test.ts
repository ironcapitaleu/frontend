import { describe, expect, it } from "vitest";

import { alwaysEmptyScreenerSource } from "./always-empty";

describe("alwaysEmptyScreenerSource", () => {
	it("should resolve no rows when loaded", async () => {
		const source = alwaysEmptyScreenerSource();

		const expectedResult = 0;

		const result = (await source.load()).rows.length;

		expect(result).toBe(expectedResult);
	});
});
