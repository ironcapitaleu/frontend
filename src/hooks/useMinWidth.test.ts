import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useMinWidth } from "./useMinWidth";

describe("useMinWidth", () => {
	it("should ask for the new width when the width changes", () => {
		const matchMedia = vi.spyOn(window, "matchMedia");
		const { rerender } = renderHook(({ width }) => useMinWidth(width), {
			initialProps: { width: 1280 },
		});

		const expectedResult = "(min-width: 1385px)";

		rerender({ width: 1385 });
		const result = matchMedia.mock.lastCall?.[0];

		expect(result).toBe(expectedResult);
	});
});
