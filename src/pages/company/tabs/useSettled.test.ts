import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SETTLE_MS, useSettled } from "./useSettled";

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
});

/** Renders the hook with `first`, then gives it `second`. */
function settle(first: string, second: string) {
	const hook = renderHook(({ text }) => useSettled(text), {
		initialProps: { text: first },
	});
	hook.rerender({ text: second });
	return hook;
}

describe("useSettled", () => {
	it("should keep the text before when the new text has not rested long enough", () => {
		const { result } = settle("before", "after");

		act(() => vi.advanceTimersByTime(SETTLE_MS - 1));

		expect(result.current).toBe("before");
	});

	it("should give the new text when it has rested long enough", () => {
		const { result } = settle("before", "after");

		act(() => vi.advanceTimersByTime(SETTLE_MS));

		expect(result.current).toBe("after");
	});
});
