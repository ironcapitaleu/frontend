import { describe, expect, it } from "vitest";

import {
	BUILD_IN_PLAYED_KEY,
	type BuildInStorage,
	isBuildInDue,
	markBuildInPlayed,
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

describe("isBuildInDue", () => {
	it("should return true when the visit has played no build-in", () => {
		const expectedResult = true;

		const result = isBuildInDue(memoryStorage());

		expect(result).toBe(expectedResult);
	});

	it("should return false when the visit already played the build-in", () => {
		const storage = memoryStorage({ [BUILD_IN_PLAYED_KEY]: "1" });

		const expectedResult = false;

		const result = isBuildInDue(storage);

		expect(result).toBe(expectedResult);
	});

	it("should return false when storage throws", () => {
		const expectedResult = false;

		const result = isBuildInDue(throwingStorage);

		expect(result).toBe(expectedResult);
	});

	it("should return false when there is no storage", () => {
		const expectedResult = false;

		const result = isBuildInDue(null);

		expect(result).toBe(expectedResult);
	});
});

describe("markBuildInPlayed", () => {
	it("should make the build-in not due when it records the play", () => {
		const storage = memoryStorage();

		const expectedResult = false;

		markBuildInPlayed(storage);
		const result = isBuildInDue(storage);

		expect(result).toBe(expectedResult);
	});

	it("should not throw when storage throws", () => {
		const act = () => markBuildInPlayed(throwingStorage);

		expect(act).not.toThrow();
	});
});
