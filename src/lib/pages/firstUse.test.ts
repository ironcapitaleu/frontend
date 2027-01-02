import { describe, expect, it, vi } from "vitest";

import { onFirstUse } from "./firstUse";

describe("onFirstUse", () => {
	it("should run the work once when the visitor uses the page twice", () => {
		const work = vi.fn();
		onFirstUse(work);

		const expectedResult = 1;

		window.dispatchEvent(new Event("pointermove"));
		window.dispatchEvent(new Event("keydown"));
		const result = work.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should never run the work when the wait ended before", () => {
		const work = vi.fn();

		const expectedResult = 0;

		onFirstUse(work)();
		window.dispatchEvent(new Event("pointermove"));
		const result = work.mock.calls.length;

		expect(result).toBe(expectedResult);
	});
});
