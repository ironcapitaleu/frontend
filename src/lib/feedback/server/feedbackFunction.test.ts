// @vitest-environment node
// The function runs on Workers, so its tests use the Request, File and crypto of Node, not jsdom.
import { describe, expect, it } from "vitest";

import { feedbackDependencies } from "./feedbackFunction";

const SECRETS = {
	FEEDBACK_HASH_KEY: "key",
	TURNSTILE_SECRET_KEY: "secret",
	LINEAR_API_KEY: "linear",
};

describe("feedbackDependencies", () => {
	it("should return null when a secret is missing", () => {
		const expectedResult = null;

		const result = feedbackDependencies(
			{ ...SECRETS, LINEAR_API_KEY: "" },
			fetch,
		);

		expect(result).toBe(expectedResult);
	});

	it("should choose production when the variable says production", () => {
		const expectedResult = "production";

		const result = feedbackDependencies(
			{ ...SECRETS, FEEDBACK_ENVIRONMENT: "production" },
			fetch,
		)?.environment;

		expect(result).toBe(expectedResult);
	});

	it("should choose development when the variable is missing", () => {
		const expectedResult = "development";

		const result = feedbackDependencies(SECRETS, fetch)?.environment;

		expect(result).toBe(expectedResult);
	});
});
