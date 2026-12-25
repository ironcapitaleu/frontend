import { afterEach, describe, expect, it, vi } from "vitest";

import {
	localStorageOrNull,
	type RecentStorage,
	readRecent,
	storeRecent,
} from "./recentStorage";

const KEY = "arkadic-test";

afterEach(() => {
	vi.restoreAllMocks();
	localStorage.clear();
});

describe("storeRecent", () => {
	it("should drop the earlier value when the new write fails", () => {
		const alwaysFullStorage: RecentStorage = {
			getItem: (key) => localStorage.getItem(key),
			removeItem: (key) => localStorage.removeItem(key),
			setItem: () => {
				throw new Error("full");
			},
		};
		storeRecent(localStorage, KEY, "earlier", 0);

		const expectedResult = null;

		storeRecent(alwaysFullStorage, KEY, "new", 0);
		const result = readRecent(localStorage, KEY, 0);

		expect(result).toBe(expectedResult);
	});
});

describe("localStorageOrNull", () => {
	it("should return null when the browser blocks the storage", () => {
		vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
			throw new Error("blocked");
		});

		const expectedResult = null;

		const result = localStorageOrNull();

		expect(result).toBe(expectedResult);
	});
});
