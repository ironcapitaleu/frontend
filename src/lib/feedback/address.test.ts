import { describe, expect, it } from "vitest";

import { shareableAddress } from "./address";

describe("shareableAddress", () => {
	it("should drop the token when the address is a sign-in link", () => {
		const expectedResult = "https://arkadic.dev/auth/confirm?type=email";

		const result = shareableAddress(
			"https://arkadic.dev/auth/confirm?token_hash=abc123&type=email",
		).href;

		expect(result).toBe(expectedResult);
	});

	it("should drop the code when the address is the return of a sign-in", () => {
		const expectedResult = "https://arkadic.dev/auth/callback";

		const result = shareableAddress(
			"https://arkadic.dev/auth/callback?code=abc123",
		).href;

		expect(result).toBe(expectedResult);
	});

	it("should drop the request ID when the address is an access request of an app", () => {
		const expectedResult = "https://arkadic.dev/oauth/consent";

		const result = shareableAddress(
			"https://arkadic.dev/oauth/consent?authorization_id=abc123",
		).href;

		expect(result).toBe(expectedResult);
	});

	it("should drop the fragment when the address carries tokens in it", () => {
		const expectedResult = "https://arkadic.dev/";

		const result = shareableAddress(
			"https://arkadic.dev/#access_token=abc&refresh_token=def",
		).href;

		expect(result).toBe(expectedResult);
	});

	it("should keep the other query keys when the address has no secret", () => {
		const expectedResult = "https://arkadic.dev/companies/AAPL?view=quarterly";

		const result = shareableAddress(
			"https://arkadic.dev/companies/AAPL?view=quarterly",
		).href;

		expect(result).toBe(expectedResult);
	});
});
