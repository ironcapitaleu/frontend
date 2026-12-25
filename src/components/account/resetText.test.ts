import { describe, expect, it } from "vitest";

import { timeUntil, utcTime } from "./resetText";

const MIDNIGHT = new Date("2026-12-25T00:00:00Z");

describe("timeUntil", () => {
	it.each([
		["in 9 hours", "2026-12-24T15:20:00Z"],
		["in 1 hour", "2026-12-24T22:40:00Z"],
		["in less than an hour", "2026-12-24T23:00:01Z"],
		["in less than an hour", "2026-12-25T02:00:00Z"],
	])("should write `%s` when the time is %s", (text, now) => {
		const expectedResult = text;

		const result = timeUntil(MIDNIGHT, new Date(now));

		expect(result).toBe(expectedResult);
	});
});

describe("utcTime", () => {
	it("should write two digits for the hour when the time is midnight", () => {
		const expectedResult = "00:00 UTC";

		const result = utcTime(MIDNIGHT);

		expect(result).toBe(expectedResult);
	});
});
