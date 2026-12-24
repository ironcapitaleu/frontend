import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useMinWidth } from "./useMinWidth";

describe("useMinWidth", () => {
	it("should become true when the screen passes a width that changed", () => {
		let screenWidth = 1300;
		const listeners = new Map<string, () => void>();
		vi.spyOn(window, "matchMedia").mockImplementation(
			(query: string) =>
				({
					matches: screenWidth >= Number(/\d+/.exec(query)?.[0]),
					addEventListener: (_type: string, listener: () => void) =>
						listeners.set(query, listener),
					removeEventListener: () => listeners.delete(query),
				}) as unknown as MediaQueryList,
		);
		const { result: hook, rerender } = renderHook(
			({ width }) => useMinWidth(width),
			{ initialProps: { width: 1280 } },
		);
		rerender({ width: 1385 });

		const expectedResult = { before: false, after: true };

		const before = hook.current;
		act(() => {
			screenWidth = 1400;
			listeners.get("(min-width: 1385px)")?.();
		});
		const result = { before, after: hook.current };

		expect(result).toEqual(expectedResult);
	});
});
