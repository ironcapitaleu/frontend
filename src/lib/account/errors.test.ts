import { describe, expect, it } from "vitest";

import { FailedAccountDeletion } from "./errors";

describe("FailedAccountDeletion", () => {
	it.each([
		[
			"name the reason",
			"it has one",
			new FailedAccountDeletion("The service is in maintenance"),
			"[FailedAccountDeletion] The account was not deleted, Reason: 'The service is in maintenance'",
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
});
