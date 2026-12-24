import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FailedApiKeyRequest, MissingApiAccess } from "../lib/apiKeys/errors";
import { useKeyAction } from "./useKeyAction";

describe("useKeyAction", () => {
	it.each([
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
