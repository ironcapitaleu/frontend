import { describe, expect, it } from "vitest";

import { isCik } from "./cik";

describe("isCik", () => {
	it.each([
		["0000320193", true],
		["320193", false],
		["00003201930", false],
		["AAPL000000", false],
		[320193, false],
	])(
		"should return the right answer when the value is %j",
		(value, expectedResult) => {
			const result = isCik(value);

			expect(result).toBe(expectedResult);
		},
	);
});
