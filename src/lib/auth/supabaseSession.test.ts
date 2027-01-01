import { afterEach, describe, expect, it, vi } from "vitest";

import {
	canHoldSupabaseUser,
	onSupabaseSessionElsewhere,
	supabaseSessionKey,
} from "./supabaseSession";

const KEY = "sb-stub-auth-token";

describe("supabaseSessionKey", () => {
	it("should hold the name of the project when the address is one of Supabase", () => {
		const expectedResult = KEY;

		const result = supabaseSessionKey("https://stub.supabase.co");

		expect(result).toBe(expectedResult);
	});
});

describe("canHoldSupabaseUser", () => {
	afterEach(() => {
		vi.restoreAllMocks();
		window.localStorage.clear();
		window.history.replaceState(null, "", "/");
	});

	it.each([
		["the browser stores nothing", "/", null, false],
		["the browser stores a session", "/", "{}", true],
		["a provider answers with a token", "/#access_token=abc", null, true],
		["a provider answers with a code", "/account?code=abc", null, true],
		["the address names a part of the page", "/about#prices", null, false],
	])(
		"should tell if a user is possible when %s",
		(_case, path, session, expectedResult) => {
			window.history.replaceState(null, "", path);
			if (session !== null) window.localStorage.setItem(KEY, session);

			const result = canHoldSupabaseUser(KEY);

			expect(result).toBe(expectedResult);
		},
	);

	it("should say that no user is possible when the browser blocks the storage", () => {
		vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
			throw new DOMException("denied", "SecurityError");
		});

		const expectedResult = false;

		const result = canHoldSupabaseUser(KEY);

		expect(result).toBe(expectedResult);
	});
});

describe("onSupabaseSessionElsewhere", () => {
	it.each([
		["stores a session", { key: KEY, newValue: "{}" }, 1],
		["removes the session", { key: KEY, newValue: null }, 0],
		["stores another value", { key: "theme", newValue: "dark" }, 0],
	])(
		"should call the listener only for a new session when another tab %s",
		(_case, change, expectedResult) => {
			const listener = vi.fn();
			const stop = onSupabaseSessionElsewhere(KEY, listener);

			window.dispatchEvent(new StorageEvent("storage", change));
			stop();
			const result = listener.mock.calls.length;

			expect(result).toBe(expectedResult);
		},
	);

	it("should not call the listener when the watch ended", () => {
		const listener = vi.fn();

		const expectedResult = 0;

		onSupabaseSessionElsewhere(KEY, listener)();
		window.dispatchEvent(
			new StorageEvent("storage", { key: KEY, newValue: "{}" }),
		);
		const result = listener.mock.calls.length;

		expect(result).toBe(expectedResult);
	});
});
