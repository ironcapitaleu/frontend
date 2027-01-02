import { afterEach, describe, expect, it, vi } from "vitest";

import { loadToast } from "./loadToast";

describe("loadToast", () => {
	afterEach(() => {
		vi.doUnmock("sonner");
		vi.resetModules();
	});

	it("should return null when the code of the toasts does not load", async () => {
		vi.resetModules();
		vi.doMock("sonner", () => Promise.reject(new Error("404")));

		const expectedResult = null;

		const result = await loadToast();

		expect(result).toBe(expectedResult);
	});
});
