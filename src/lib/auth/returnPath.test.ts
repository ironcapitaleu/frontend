import { afterEach, describe, expect, it } from "vitest";

import type { RecentStorage } from "../recentStorage";
import {
	parseReturnPath,
	RETURN_PATH_KEY,
	readReturnPath,
	returnPathOfState,
	savingOfState,
	signInState,
	storeReturnPath,
} from "./returnPath";

const MINUTE_MS = 60 * 1000;

const alwaysThrowingStorage: RecentStorage = {
	getItem: () => {
		throw new Error("blocked");
	},
	setItem: () => {
		throw new Error("blocked");
	},
	removeItem: () => {
		throw new Error("blocked");
	},
};

afterEach(() => localStorage.clear());

describe("parseReturnPath", () => {
	it("should keep the query and the hash when the path is on this site", () => {
		const expectedResult = "/companies/AAPL/income?period=quarterly#sales";

		const result = parseReturnPath(expectedResult);

		expect(result).toBe(expectedResult);
	});

	it.each([
		"https://evil.example",
		"//evil.example",
		"/\\evil.example",
		"/.//evil.example",
		"/\t/evil.example",
		"javascript:alert(1)",
		"screener",
		"",
		"/login",
		"/Login",
		"/auth/confirm?token_hash=abc",
		null,
		42,
	])("should return null when the value is %j", (value) => {
		const expectedResult = null;

		const result = parseReturnPath(value);

		expect(result).toBe(expectedResult);
	});
});

describe("signInState", () => {
	it("should name the current page when the visitor is on a page of the site", () => {
		const expectedResult = { returnPath: "/screener?a=1#b" };

		const result = signInState({
			pathname: "/screener",
			search: "?a=1",
			hash: "#b",
		});

		expect(result).toEqual(expectedResult);
	});

	it("should keep the page of the state when the visitor is on the sign-in page", () => {
		const expectedResult = { returnPath: "/screener" };

		const result = signInState({
			pathname: "/login",
			search: "",
			hash: "",
			state: expectedResult,
		});

		expect(result).toEqual(expectedResult);
	});

	it("should return null when the visitor opened the sign-in page directly", () => {
		const expectedResult = null;

		const result = signInState({ pathname: "/login", search: "", hash: "" });

		expect(result).toBe(expectedResult);
	});
});

describe("returnPathOfState", () => {
	it.each([null, "text", {}, { returnPath: "//evil.example" }])(
		"should return null when the state is %j",
		(state) => {
			const expectedResult = null;

			const result = returnPathOfState(state);

			expect(result).toBe(expectedResult);
		},
	);
});

describe("readReturnPath", () => {
	it("should return the stored path when it is younger than an hour", () => {
		storeReturnPath(localStorage, "/screener", 0);

		const expectedResult = "/screener";

		const result = readReturnPath(localStorage, 59 * MINUTE_MS);

		expect(result).toBe(expectedResult);
	});

	it("should return null when the stored path is an hour old", () => {
		storeReturnPath(localStorage, "/screener", 0);

		const expectedResult = null;

		const result = readReturnPath(localStorage, 60 * MINUTE_MS);

		expect(result).toBe(expectedResult);
	});

	it("should return null when a null path replaced the stored one", () => {
		storeReturnPath(localStorage, "/screener", 0);
		storeReturnPath(localStorage, null, 0);

		const expectedResult = null;

		const result = readReturnPath(localStorage, 0);

		expect(result).toBe(expectedResult);
	});

	it.each(["not json", "{}", '{"value":"//evil.example","at":0}'])(
		"should return null when the storage holds %s",
		(text) => {
			localStorage.setItem(RETURN_PATH_KEY, text);

			const expectedResult = null;

			const result = readReturnPath(localStorage, 0);

			expect(result).toBe(expectedResult);
		},
	);

	it("should return null when the storage throws", () => {
		storeReturnPath(alwaysThrowingStorage, "/screener", 0);

		const expectedResult = null;

		const result = readReturnPath(alwaysThrowingStorage, 0);

		expect(result).toBe(expectedResult);
	});
});

describe("savingOfState", () => {
	it("should return the company name when the state holds one", () => {
		const state = { returnPath: "/companies/NKE", saving: "NIKE, Inc." };

		const expectedResult = "NIKE, Inc.";

		const result = savingOfState(state);

		expect(result).toBe(expectedResult);
	});

	it.each([
		null,
		"NIKE, Inc.",
		{ returnPath: "/companies/NKE" },
		{ returnPath: "/companies/NKE", saving: 7 },
	])("should return null when the state is %j", (state) => {
		const expectedResult = null;

		const result = savingOfState(state);

		expect(result).toBe(expectedResult);
	});
});
