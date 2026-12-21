// @vitest-environment node
// The function runs on Workers, so its tests use the Request, File and crypto of Node, not jsdom.
import { describe, expect, it } from "vitest";

import { turnstileHumanCheck } from "./turnstileHumanCheck";

function answering(status: number, body: unknown): typeof fetch {
	return async () => Response.json(body, { status });
}

describe("turnstileHumanCheck", () => {
	it("should pass the token when Turnstile answers success", async () => {
		const check = turnstileHumanCheck(
			"secret",
			answering(200, { success: true }),
		);

		const expectedResult = true;

		const result = await check.verify("token", "203.0.113.7");

		expect(result).toBe(expectedResult);
	});

	it("should fail the token when Turnstile answers no success", async () => {
		const check = turnstileHumanCheck(
			"secret",
			answering(200, {
				success: false,
				"error-codes": ["invalid-input-response"],
			}),
		);

		const expectedResult = false;

		const result = await check.verify("token", "203.0.113.7");

		expect(result).toBe(expectedResult);
	});

	it("should fail the token when Turnstile answers a status other than 200", async () => {
		const check = turnstileHumanCheck(
			"secret",
			answering(500, { success: true }),
		);

		const expectedResult = false;

		const result = await check.verify("token", "203.0.113.7");

		expect(result).toBe(expectedResult);
	});

	it("should fail the token when the request fails", async () => {
		const check = turnstileHumanCheck("secret", async () => {
			throw new TypeError("network down");
		});

		const expectedResult = false;

		const result = await check.verify("token", "203.0.113.7");

		expect(result).toBe(expectedResult);
	});
});
