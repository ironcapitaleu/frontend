import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { usageGatewayAt, useUsageGateway } from "./UsageGatewayContext";

describe("usageGatewayAt", () => {
	it.each([
		["the build has no API address", undefined, false],
		["the API address is empty", "", false],
		["the build has an API address", "https://api.arkadic.test", true],
	])(
		"should decide whether the site has the usage when %s",
		(_condition, apiUrl, expectedResult) => {
			const result = usageGatewayAt(apiUrl) !== null;

			expect(result).toBe(expectedResult);
		},
	);
});

describe("useUsageGateway", () => {
	it("should throw a guidance error when used outside a UsageGatewayProvider", () => {
		const expectedResult =
			"useUsageGateway must be used within a UsageGatewayProvider";

		const result = () => renderHook(() => useUsageGateway());

		expect(result).toThrow(expectedResult);
	});
});
