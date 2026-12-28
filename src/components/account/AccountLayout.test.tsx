import { describe, expect, it } from "vitest";

import { renderHook } from "../../test/render";
import { useAccountUser } from "./AccountLayout";

describe("useAccountUser", () => {
	it("should throw a guidance error when used outside an AccountLayout", () => {
		const expectedResult =
			"useAccountUser must be used within an AccountLayout";

		const result = () => renderHook(() => useAccountUser());

		expect(result).toThrow(expectedResult);
	});
});
