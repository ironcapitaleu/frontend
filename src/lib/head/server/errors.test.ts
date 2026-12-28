import { describe, expect, it } from "vitest";

import { FailedPageRender } from "./errors";

describe("FailedPageRender", () => {
	it("should name the page and the cause when it wraps another error", () => {
		const expectedResult =
			"[FailedPageRender] The page /about did not render without a browser, Caused by: window is not defined";

		const result = new FailedPageRender(
			"/about",
			new Error("window is not defined"),
		).message;

		expect(result).toBe(expectedResult);
	});
});
