import { describe, expect, it } from "vitest";

import { parseSignInCode } from "./signInCode";

describe("parseSignInCode", () => {
	it("should return the six digits when the input holds six digits", () => {
		const expectedResult = "123456";

		const result = parseSignInCode("123456");

		expect(result).toBe(expectedResult);
	});

	it("should drop the spaces when the input is a pasted code with spaces", () => {
		const expectedResult = "123456";

		const result = parseSignInCode(" 123 456 ");

		expect(result).toBe(expectedResult);
	});

	it.each(["", "12345", "1234567", "12a456"])(
		"should return null when the input is '%s'",
		(raw) => {
			const expectedResult = null;

			const result = parseSignInCode(raw);

			expect(result).toBe(expectedResult);
		},
	);
});
