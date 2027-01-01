import { describe, expect, it } from "vitest";

import { loadFailures, median } from "./loadLimits.mjs";

describe("median", () => {
	it("should return the middle value when one run is slow", () => {
		const expectedResult = 1000;

		const result = median([900, 9000, 1000]);

		expect(result).toBe(expectedResult);
	});
});

describe("loadFailures", () => {
	it("should name only the page that shows after its limit when another page is at its limit", () => {
		const limits = [
			{ path: "/", limitMs: 3000 },
			{ path: "/companies/AAPL", limitMs: 4000 },
		];

		const expectedResult = [
			"The largest part of /companies/AAPL shows after 4001 ms. The limit is 4000 ms.",
		];

		const result = loadFailures({ "/": 3000, "/companies/AAPL": 4001 }, limits);

		expect(result).toEqual(expectedResult);
	});
});
