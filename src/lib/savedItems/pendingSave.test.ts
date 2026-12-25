import { afterEach, describe, expect, it } from "vitest";

import { storeRecent } from "../recentStorage";
import {
	PENDING_SAVE_KEY,
	readPendingSave,
	storePendingSave,
} from "./pendingSave";
import type { ScreenSettings } from "./screenSettings";

const screen = {
	filters: { search: "", ranges: { netMarginTtm: { min: 0.2, max: null } } },
	sort: { field: "name", direction: "asc" },
	columns: ["netMarginTtm"],
	includeStoppedFilers: false,
} satisfies ScreenSettings;
const nike = { cik: "0000320187", name: "NIKE, Inc." };

afterEach(() => localStorage.clear());

describe("readPendingSave", () => {
	it("should return the company when one is stored", () => {
		storePendingSave(localStorage, nike, 0);

		const expectedResult = nike;

		const result = readPendingSave(localStorage, 0);

		expect(result).toEqual(expectedResult);
	});

	it("should return the screen when one is stored", () => {
		storePendingSave(localStorage, { screen }, 0);

		const expectedResult = { screen };

		const result = readPendingSave(localStorage, 0);

		expect(result).toEqual(expectedResult);
	});

	it("should return null when null replaced the company", () => {
		storePendingSave(localStorage, nike, 0);
		storePendingSave(localStorage, null, 0);

		const expectedResult = null;

		const result = readPendingSave(localStorage, 0);

		expect(result).toBe(expectedResult);
	});

	it("should return null when the company is an hour old", () => {
		storePendingSave(localStorage, nike, 0);

		const expectedResult = null;

		const result = readPendingSave(localStorage, 60 * 60 * 1000);

		expect(result).toBe(expectedResult);
	});

	it.each([
		["a text", "NIKE"],
		["a company without a CIK", { name: nike.name }],
		["a company with a short CIK", { ...nike, cik: "320187" }],
		["a screen with an unknown part", { screen: { ...screen, more: 1 } }],
		["a company without a name", { cik: nike.cik }],
	])("should return null when the storage holds %s", (_, value) => {
		storeRecent(localStorage, PENDING_SAVE_KEY, value, 0);

		const expectedResult = null;

		const result = readPendingSave(localStorage, 0);

		expect(result).toBe(expectedResult);
	});
});
