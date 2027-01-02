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
	it("should name only the times over their limit when other times are at their limit", () => {
		const limits = { largestMs: 3000, contentMs: 4000 };
		const pages = [
			{ path: "/", limits },
			{ path: "/late", limits },
			{ path: "/slow-content", limits },
			{ path: "/no-content-limit", limits: { largestMs: 3000 } },
		];
		const times = {
			"/": { largestMs: 3000, contentMs: 4000 },
			"/late": { largestMs: 3001, contentMs: 4000 },
			"/slow-content": { largestMs: 3000, contentMs: 4001 },
			"/no-content-limit": { largestMs: 3000, contentMs: 9000 },
		};

		const expectedResult = [
			"The largest part of /late shows after 3001 ms. The limit is 3000 ms.",
			"The content of /slow-content shows after 4001 ms. The limit is 4000 ms.",
		];

		const result = loadFailures(times, pages);

		expect(result).toEqual(expectedResult);
	});
});
