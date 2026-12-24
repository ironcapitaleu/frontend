import { afterEach, describe, expect, it } from "vitest";

import {
	PENDING_SAVE_KEY,
	readPendingSave,
	storePendingSave,
} from "./pendingSave";

const nike = { cik: "0000320187", name: "NIKE, Inc." };

afterEach(() => localStorage.clear());

describe("readPendingSave", () => {
	it("should return the company when one is stored", () => {
		storePendingSave(nike);

		const expectedResult = nike;

		const result = readPendingSave();

		expect(result).toEqual(expectedResult);
	});

	it("should return null when null replaced the company", () => {
		storePendingSave(nike);
		storePendingSave(null);

		const expectedResult = null;

		const result = readPendingSave();

		expect(result).toBe(expectedResult);
	});

	it("should return null when the company is an hour old", () => {
		const hourAgo = Date.now() - 60 * 60 * 1000;
		localStorage.setItem(
			PENDING_SAVE_KEY,
			JSON.stringify({ value: nike, at: hourAgo }),
		);

		const expectedResult = null;

		const result = readPendingSave();

		expect(result).toBe(expectedResult);
	});

	it.each([
		["a text", "NIKE"],
		["a company without a name", { cik: nike.cik }],
	])("should return null when the storage holds %s", (_, value) => {
		localStorage.setItem(
			PENDING_SAVE_KEY,
			JSON.stringify({ value, at: Date.now() }),
		);

		const expectedResult = null;

		const result = readPendingSave();

		expect(result).toBe(expectedResult);
	});
});
