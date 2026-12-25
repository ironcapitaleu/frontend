import { describe, expect, it } from "vitest";

import { isCik } from "./cik";

describe("isCik", () => {
	it.each([
		[true, "0000320193"],
		[false, "320193"],
		[false, "00003201930"],
		[false, "AAPL000000"],
		[false, 1000320193],
	])("should return %j when the value is %j", (expectedResult, value) => {
		const result = isCik(value);

		expect(result).toBe(expectedResult);
	});
});
