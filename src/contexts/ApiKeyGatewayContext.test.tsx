import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useApiKeyGateway } from "./ApiKeyGatewayContext";

describe("useApiKeyGateway", () => {
	it("should throw a guidance error when used outside an ApiKeyGatewayProvider", () => {
		const expectedResult =
			"useApiKeyGateway must be used within an ApiKeyGatewayProvider";

		const result = () => renderHook(() => useApiKeyGateway());

		expect(result).toThrow(expectedResult);
	});
});
