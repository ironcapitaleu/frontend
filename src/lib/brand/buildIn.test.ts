import { afterEach, describe, expect, it, vi } from "vitest";

import {
	BUILD_IN_PLAYED_KEY,
	type BuildInStorage,
	claimBuildIn,
	sessionStorageOrNull,
} from "./buildIn";

/** A storage that keeps its items in a map. */
function memoryStorage(items: Record<string, string> = {}): BuildInStorage {
	const map = new Map(Object.entries(items));
	return {
		getItem: (key) => map.get(key) ?? null,
		setItem: (key, value) => {
			map.set(key, value);
		},
	};
}

/** A storage whose every call throws, as in a blocked private window. */
const throwingStorage: BuildInStorage = {
	getItem: () => {
		throw new Error("blocked");
	},
	setItem: () => {
		throw new Error("blocked");
	},
};

/** A storage that reads but cannot write, as a full storage does. */
const fullStorage: BuildInStorage = {
	getItem: () => null,
	setItem: () => {
		throw new Error("QuotaExceededError");
	},
};

describe("claimBuildIn", () => {
	it("should return true when the visit has played no build-in", () => {
		const expectedResult = true;

		const result = claimBuildIn(memoryStorage());

		expect(result).toBe(expectedResult);
	});

	it("should return false when the visit already played the build-in", () => {
		const storage = memoryStorage({ [BUILD_IN_PLAYED_KEY]: "1" });

		const expectedResult = false;

		const result = claimBuildIn(storage);

		expect(result).toBe(expectedResult);
	});

	it("should return false when a second load claims the build-in", () => {
		const storage = memoryStorage();
		claimBuildIn(storage);

		const expectedResult = false;

		const result = claimBuildIn(storage);

		expect(result).toBe(expectedResult);
	});

	it("should return false when storage throws", () => {
		const expectedResult = false;

		const result = claimBuildIn(throwingStorage);

		expect(result).toBe(expectedResult);
	});

	it("should return false when storage reads but cannot record the play", () => {
		const expectedResult = false;

		const result = claimBuildIn(fullStorage);

		expect(result).toBe(expectedResult);
	});

	it("should return false when there is no storage", () => {
		const expectedResult = false;

		const result = claimBuildIn(null);

		expect(result).toBe(expectedResult);
	});
});

describe("sessionStorageOrNull", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("should return null when reading the session storage throws", () => {
		vi.spyOn(window, "sessionStorage", "get").mockImplementation(() => {
			throw new Error("SecurityError");
		});

		const expectedResult = null;

		const result = sessionStorageOrNull();

		expect(result).toBe(expectedResult);
	});
});
