import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { tabsByCik } from "./tabsByCik.mjs";

/** Reads one tab for every company but `BAD`. */
async function readTabs(cik) {
	if (cik === "BAD") {
		throw new Error("no such file");
	}
	return ["segments"];
}

describe("tabsByCik", () => {
	beforeEach(() => {
		vi.spyOn(console, "error").mockImplementation(() => {});
	});
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("should leave out only the company whose file fails when the other files are readable", async () => {
		const expectedResult = new Map([
			["1", ["segments"]],
			["2", ["segments"]],
		]);

		const result = await tabsByCik(["1", "BAD", "2"], readTabs);

		expect(result).toEqual(expectedResult);
	});

	it("should throw when every file fails", async () => {
		const expectedResult = "no company file is readable";

		const result = tabsByCik(["BAD"], readTabs);

		await expect(result).rejects.toThrow(expectedResult);
	});
});
