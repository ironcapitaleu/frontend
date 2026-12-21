// @vitest-environment node
// The function runs on Workers, so its tests use the Request of Node, not jsdom.
import { afterEach, describe, expect, it, vi } from "vitest";

import { onRequestPost } from "./feedback";

describe("onRequestPost", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("should answer 503 when the function has no secrets", async () => {
		vi.spyOn(console, "warn").mockImplementation(() => {});
		const request = new Request("https://arkadic.dev/api/feedback", {
			method: "POST",
		});

		const expectedResult = 503;

		const result = (await onRequestPost({ request, env: {} })).status;

		expect(result).toBe(expectedResult);
	});
});
