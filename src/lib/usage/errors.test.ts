import { describe, expect, it } from "vitest";

import { FailedUsageRequest } from "./errors";

describe("FailedUsageRequest", () => {
	it.each([
		[
			"end with the reason",
			"it has one",
			"HTTP status 503",
			"[FailedUsageRequest] The request about the API calls did not complete, Reason: 'HTTP status 503'",
		],
		[
			"end after the description",
			"it has no reason",
			null,
			"[FailedUsageRequest] The request about the API calls did not complete",
		],
	])("should %s when %s", (_, __, reason, message) => {
		const expectedResult = message;

		const result = new FailedUsageRequest(reason).message;

		expect(result).toBe(expectedResult);
	});

	it("should keep the cause when it has one", () => {
		const thrown = new TypeError("Failed to fetch");

		const expectedResult = thrown;

		const result = new FailedUsageRequest(thrown.message, thrown).cause;

		expect(result).toBe(expectedResult);
	});
});
