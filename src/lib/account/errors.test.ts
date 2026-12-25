import { describe, expect, it } from "vitest";

import { FailedAccountDeletion } from "./errors";

describe("FailedAccountDeletion", () => {
	it.each([
		[
			"name the reason",
			"it has one",
			new FailedAccountDeletion("The sign-in is too old"),
			"[FailedAccountDeletion] The account was not deleted, Reason: 'The sign-in is too old'",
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
