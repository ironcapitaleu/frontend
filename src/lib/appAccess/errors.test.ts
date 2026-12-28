import { describe, expect, it } from "vitest";

import { FailedAuthRequest } from "../auth/errors";
import { FailedAccessCall } from "./errors";

describe("FailedAccessCall", () => {
	it("should end with the auth failure when one caused it", () => {
		const cause = new FailedAuthRequest();

		const expectedResult =
			"[FailedAccessCall] The call about the access request did not complete, Caused by: [FailedAuthRequest] The auth request could not be completed";

		const result = new FailedAccessCall(cause).message;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["did not answer", new FailedAuthRequest(), true],
		["refused the call", new FailedAuthRequest("OAuth is off"), false],
	])(
		"should say whether the service was unreachable when the service %s",
		(_condition, cause, expectedResult) => {
			const result = new FailedAccessCall(cause).isUnreachable;

			expect(result).toBe(expectedResult);
		},
	);
});
