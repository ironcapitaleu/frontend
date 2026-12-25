import {
	AuthError,
	AuthRetryableFetchError,
	type User,
	type UserIdentity,
} from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import { FailedAuthRequest, InvalidSignInCode } from "./errors";
import type { ProviderConnection } from "./gateway";
import { toAuthFailure, toAuthUser, toProviderConnections } from "./mappers";

/** A vendor `User` carrying only the fields {@link toAuthUser} reads. */
function makeUser(overrides: Partial<User> = {}): User {
	return {
		id: "user-1",
		email: "investor@arkadic.test",
		...overrides,
	} as unknown as User;
}

/** A vendor identity with only the fields that {@link toProviderConnections} reads. */
function makeIdentity(provider: string, email?: string): UserIdentity {
	return {
		identity_id: `${provider}-1`,
		provider,
		identity_data: { email },
	} as unknown as UserIdentity;
}

describe("toAuthUser", () => {
	it("should return null when there is no user", () => {
		const expectedResult = null;

		const result = toAuthUser(null);

		expect(result).toBe(expectedResult);
	});

	it("should map id and email when given a user", () => {
		const user = makeUser({ id: "abc", email: "a@b.test" });

		const expectedResult = { id: "abc", email: "a@b.test" };

		const result = toAuthUser(user);

		expect(result).toEqual(expectedResult);
	});

	it("should map a missing email to null when the email is undefined", () => {
		const user = makeUser({ email: undefined });

		const expectedResult = { id: "user-1", email: null };

		const result = toAuthUser(user);

		expect(result).toEqual(expectedResult);
	});
});

describe("toProviderConnections", () => {
	it("should list only the provider accounts when the user also has an email identity", () => {
		const user = makeUser({
			identities: [
				makeIdentity("email", "investor@arkadic.test"),
				makeIdentity("google", "investor@arkadic.test"),
			],
		});

		const expectedResult = [
			{
				id: "google-1",
				provider: "google",
				email: "investor@arkadic.test",
				removable: true,
			},
		];

		const result = toProviderConnections(user);

		expect(result).toEqual(expectedResult);
	});

	it("should return no connections when the user carries no identities", () => {
		const user = makeUser({ identities: undefined });

		const expectedResult: ProviderConnection[] = [];

		const result = toProviderConnections(user);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		{ situation: "the provider gave none", email: undefined },
		{ situation: "the provider gave an empty one", email: "" },
	])("should map the email to null when $situation", ({ email }) => {
		const user = makeUser({ identities: [makeIdentity("github", email)] });

		const expectedResult = null;

		const result = toProviderConnections(user)[0].email;

		expect(result).toBe(expectedResult);
	});

	it.each([
		{
			outcome: "the account as not removable",
			situation: "it is the only identity",
			identities: [makeIdentity("google", "investor@arkadic.test")],
			expectedResult: [false],
		},
		{
			outcome: "only the account with the other email as removable",
			situation: "the other identity has another email",
			identities: [
				makeIdentity("google", "investor@arkadic.test"),
				makeIdentity("github", "other@arkadic.test"),
			],
			expectedResult: [false, true],
		},
		{
			outcome: "both accounts as removable",
			situation: "the other identity spells the email in upper case",
			identities: [
				makeIdentity("google", "investor@arkadic.test"),
				makeIdentity("github", "Investor@Arkadic.test"),
			],
			expectedResult: [true, true],
		},
	])(
		"should report $outcome when $situation",
		({ identities, expectedResult }) => {
			const user = makeUser({ identities });

			const result = toProviderConnections(user).map(
				(connection) => connection.removable,
			);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should report no account as removable when the user has no email", () => {
		const user = makeUser({
			email: undefined,
			identities: [makeIdentity("google"), makeIdentity("github")],
		});

		const expectedResult = [false, false];

		const result = toProviderConnections(user).map(
			(connection) => connection.removable,
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("toAuthFailure", () => {
	it("should map to InvalidSignInCode when the error code is otp_expired", () => {
		const error = new AuthError(
			"Token has expired or is invalid",
			403,
			"otp_expired",
		);

		const failure = toAuthFailure(error);

		expect(failure).toBeInstanceOf(InvalidSignInCode);
	});

	it("should map to FailedAuthRequest when the error code is not otp_expired", () => {
		const error = new AuthError("Service down", 503, "over_request_rate_limit");

		const failure = toAuthFailure(error);

		expect(failure).toBeInstanceOf(FailedAuthRequest);
	});

	it("should carry the vendor message through as the reason when mapping an error", () => {
		const error = new AuthError(
			"Token has expired or is invalid",
			403,
			"otp_expired",
		);

		const expectedResult =
			"[InvalidSignInCode] The code or link was not accepted, Reason: 'Token has expired or is invalid'";

		const result = toAuthFailure(error).message;

		expect(result).toBe(expectedResult);
	});

	it("should map to FailedAuthRequest with no reason when the fetch fails", () => {
		const error = new AuthRetryableFetchError("Failed to fetch", 0);

		const expectedResult =
			"[FailedAuthRequest] The auth request could not be completed";

		const result = toAuthFailure(error).message;

		expect(result).toBe(expectedResult);
	});
});
