import { describe, expect, it } from "vitest";

import { MIN_METAL_WIDTH, resolveFinish } from "./finish";

describe("resolveFinish", () => {
	it("should return flat when a metal mark is narrower than the minimum", () => {
		const expectedResult = "flat";

		const result = resolveFinish("metal", MIN_METAL_WIDTH - 1);

		expect(result).toBe(expectedResult);
	});

	it("should return metal when a metal mark is exactly the minimum width", () => {
		const expectedResult = "metal";

		const result = resolveFinish("metal", MIN_METAL_WIDTH);

		expect(result).toBe(expectedResult);
	});

	it("should keep the text finish when the mark is small", () => {
		const expectedResult = "text";

		const result = resolveFinish("text", 16);

		expect(result).toBe(expectedResult);
	});

	it("should keep the flat finish when the mark is large", () => {
		const expectedResult = "flat";

		const result = resolveFinish("flat", 200);

		expect(result).toBe(expectedResult);
	});
});
