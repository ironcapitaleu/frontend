import { describe, expect, it } from "vitest";

import { FailedAuthRequest } from "../auth/errors";
import {
	DuplicateKeyName,
	ExceededKeyLimit,
	FailedApiKeyRequest,
	MissingApiAccess,
	toApiKeyFailure,
	UnknownApiKey,
} from "./errors";

describe("The API key failures", () => {
	it.each([
		[
			new FailedApiKeyRequest("HTTP status 503"),
			"[FailedApiKeyRequest] The request about the API keys did not complete, Reason: 'HTTP status 503'",
		],
		[
			new FailedApiKeyRequest(),
			"[FailedApiKeyRequest] The request about the API keys did not complete",
		],
		[
			new MissingApiAccess(),
			"[MissingApiAccess] The plan of the account has no API calls",
		],
		[
			new ExceededKeyLimit(),
			"[ExceededKeyLimit] The account can hold no more active API keys",
		],
		[
			new DuplicateKeyName(),
			"[DuplicateKeyName] Another active API key has this name",
		],
		[
			new UnknownApiKey(),
			"[UnknownApiKey] The account has no API key with this ID",
		],
	])(
		"should use the display format when the failure is %s",
		(failure, text) => {
			const expectedResult = text;

			const result = failure.message;

			expect(result).toBe(expectedResult);
		},
	);
});

describe("toApiKeyFailure", () => {
	it("should name the auth failure as the cause when the sign-in fails", () => {
		const error = new FailedAuthRequest("Failed to fetch");

		const expectedResult =
			"[FailedApiKeyRequest] The request about the API keys did not complete, Caused by: [FailedAuthRequest] The auth request could not be completed, Reason: 'Failed to fetch'";

		const result = toApiKeyFailure(error).message;

		expect(result).toBe(expectedResult);
	});

	it("should return the same failure when it is one already", () => {
		const failure = new UnknownApiKey();

		const expectedResult = failure;

		const result = toApiKeyFailure(failure);

		expect(result).toBe(expectedResult);
	});

	it("should keep the message as the reason when the value is another error", () => {
		const expectedResult = new FailedApiKeyRequest("Failed to fetch").message;

		const result = toApiKeyFailure(new TypeError("Failed to fetch")).message;

		expect(result).toBe(expectedResult);
	});

	it("should keep the value as the cause when the value is another error", () => {
		const thrown = new TypeError("Failed to fetch");

		const expectedResult = thrown;

		const result = toApiKeyFailure(thrown).cause;

		expect(result).toBe(expectedResult);
	});

	it("should give no reason when the value is no error", () => {
		const expectedResult = new FailedApiKeyRequest().message;

		const result = toApiKeyFailure("broken").message;

		expect(result).toBe(expectedResult);
	});
});
