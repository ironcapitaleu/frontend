import { describe, expect, it } from "vitest";

import { FailedSavedItemsRequest } from "./errors";

describe("FailedSavedItemsRequest", () => {
	it.each([
		[
			"it has a reason",
			"HTTP status 503",
			"[FailedSavedItemsRequest] The request about the saved items did not complete, Reason: 'HTTP status 503'",
		],
		[
			"it has no reason",
			null,
			"[FailedSavedItemsRequest] The request about the saved items did not complete",
		],
	])("should use the display format when %s", (_, reason, expectedResult) => {
		const result = new FailedSavedItemsRequest(reason).message;

		expect(result).toBe(expectedResult);
	});
});
