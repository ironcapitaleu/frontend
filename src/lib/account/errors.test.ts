import { describe, expect, it } from "vitest";

import { FailedAccountDeletion } from "./errors";

describe("FailedAccountDeletion", () => {
	it.each([
		[
			"name the reason",
			"it has one",
			new FailedAccountDeletion("The plan did not end"),
			"[FailedAccountDeletion] The account was not deleted, Reason: 'The plan did not end'",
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
		const expectedResult = new TypeError("Cannot read the answer");

		const result = new FailedAccountDeletion(null, expectedResult).cause;

		expect(result).toBe(expectedResult);
	});
});
