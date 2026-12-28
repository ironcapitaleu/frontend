import { describe, expect, it } from "vitest";

import { callsTick } from "./UsageChart";

describe("callsTick", () => {
	it.each([
		["200", "the tick is small", 200],
		["1.5K", "the tick is above a thousand", 1500],
		["", "the tick is not a whole number", 0.5],
	])("should write %j when %s", (text, _, tick) => {
		const expectedResult = text;

		const result = callsTick(tick);

		expect(result).toBe(expectedResult);
	});
});
