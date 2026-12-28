import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
	DuplicateKeyName,
	ExceededKeyLimit,
	FailedApiKeyRequest,
	MissingApiAccess,
} from "../lib/apiKeys/errors";
import { useKeyAction } from "./useKeyAction";

describe("useKeyAction", () => {
	it.each([
		[
			"the account is full",
			new ExceededKeyLimit(),
			"Your account can hold no more active keys. Revoke one to create another.",
		],
		[
			"another active key has the name",
			new DuplicateKeyName(),
			"You already have an active key with this name. Choose another name.",
		],
		[
			"the request fails",
			new FailedApiKeyRequest(),
			"The request did not work. Try again.",
		],
		[
			"the plan has no API calls",
			new MissingApiAccess(),
			"Your plan has no API calls.",
		],
	])(
		"should hold the message of the failure when %s",
		async (_, failure, expectedResult) => {
			const { result: hook } = renderHook(() => useKeyAction());

			await act(async () => {
				await hook.current.run(() => Promise.reject(failure));
			});
			const result = hook.current.error;

			expect(result).toBe(expectedResult);
		},
	);

	it("should hold the message of the caller when the result is unknown", async () => {
		const { result: hook } = renderHook(() => useKeyAction("Look first."));

		const expectedResult = "Look first.";

		await act(async () => {
			await hook.current.run(() => Promise.reject(new FailedApiKeyRequest()));
		});
		const result = hook.current.error;

		expect(result).toBe(expectedResult);
	});

	it("should hold no message when the caller clears it", async () => {
		const { result: hook } = renderHook(() => useKeyAction());
		await act(async () => {
			await hook.current.run(() => Promise.reject(new FailedApiKeyRequest()));
		});

		const expectedResult = null;

		act(() => hook.current.clearError());
		const result = hook.current.error;

		expect(result).toBe(expectedResult);
	});
});
