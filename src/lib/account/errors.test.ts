import { describe, expect, it } from "vitest";

import { FailedAccountDeletion } from "./errors";

describe("FailedAccountDeletion", () => {
	it.each([
		[
			"name the reason",
			"it has one",
			new FailedAccountDeletion("HTTP status 503"),
			"[FailedAccountDeletion] The account was not deleted, Reason: 'HTTP status 503'",
		],
		[
			"leave out the reason",
			"it has none",
			new FailedAccountDeletion(),
			"[FailedAccountDeletion] The account was not deleted",
		],
	])("should %s when %s", (_, __, error, text) => {
		const expectedResult = text;

		const result = error.message;

		expect(result).toBe(expectedResult);
	});

	it("should keep the cause when it wraps an error", () => {
		const expectedResult = new TypeError("Failed to fetch");

		const result = new FailedAccountDeletion(null, expectedResult).cause;

		expect(result).toBe(expectedResult);
	});
});
