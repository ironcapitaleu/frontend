import { describe, expect, it } from "vitest";

import { FailedScreenerRequest } from "../../../lib/screener/errors";
import { alwaysFailingScreenerSource } from "./always-failing";

describe("alwaysFailingScreenerSource", () => {
	it("should reject with a FailedScreenerRequest when loaded", async () => {
		const source = alwaysFailingScreenerSource();

		const expectedResult = new FailedScreenerRequest();

		const result = source.load();

		await expect(result).rejects.toEqual(expectedResult);
	});
});
