import { describe, expect, it } from "vitest";

import { FailedCompanyRequest } from "../../../lib/company/errors";
import { Ticker } from "../../../lib/domain/ticker";
import {
	alwaysFailingCompanyListSource,
	alwaysFailingCompanySource,
} from "./always-failing";

describe("alwaysFailingCompanySource", () => {
	it("should reject with FailedCompanyRequest when loaded with a fixture ticker", async () => {
		const source = alwaysFailingCompanySource();

		const expectedResult = new FailedCompanyRequest();

		const result = source.load(Ticker.parse("AAPL"));

		await expect(result).rejects.toEqual(expectedResult);
	});
});

describe("alwaysFailingCompanyListSource", () => {
	it("should reject with FailedCompanyRequest when it lists the companies", async () => {
		const source = alwaysFailingCompanyListSource();

		const expectedResult = new FailedCompanyRequest();

		const result = source.list();

		await expect(result).rejects.toEqual(expectedResult);
	});
});
