import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { apiKeyGatewayAt, useApiKeyGateway } from "./ApiKeyGatewayContext";

describe("apiKeyGatewayAt", () => {
	it.each([
		["the build has no API address", undefined, false],
		["the API address is empty", "", false],
		["the build has an API address", "https://api.arkadic.test", true],
	])(
		"should decide whether the site has API keys when %s",
		(_condition, apiUrl, expectedResult) => {
			const result = apiKeyGatewayAt(apiUrl) !== null;

			expect(result).toBe(expectedResult);
		},
	);
});

describe("useApiKeyGateway", () => {
	it("should throw a guidance error when used outside an ApiKeyGatewayProvider", () => {
		const expectedResult =
			"useApiKeyGateway must be used within an ApiKeyGatewayProvider";

		const result = () => renderHook(() => useApiKeyGateway());

		expect(result).toThrow(expectedResult);
	});
});
