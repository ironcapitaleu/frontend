import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { startOnAScreen } from "@/test/phoneScreen";

import { usePhone } from "./usePhone";

describe("usePhone", () => {
	it("should be true when the screen is narrower than 768 px", () => {
		startOnAScreen("narrow");

		const expectedResult = true;

		const result = renderHook(() => usePhone()).result.current;

		expect(result).toBe(expectedResult);
	});

	it("should be false when the screen is 768 px or wider", () => {
		startOnAScreen("wide");

		const expectedResult = false;

		const result = renderHook(() => usePhone()).result.current;

		expect(result).toBe(expectedResult);
	});
});
