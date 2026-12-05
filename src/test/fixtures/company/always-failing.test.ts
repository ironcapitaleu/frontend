import { describe, expect, it } from "vitest";

import { FailedCompanyRequest } from "../../../lib/company/errors";
import { Ticker } from "../../../lib/domain/ticker";
import { alwaysFailingCompanySource } from "./always-failing";

describe("alwaysFailingCompanySource", () => {
	it("should reject with FailedCompanyRequest when loaded with a fixture ticker", async () => {
		const source = alwaysFailingCompanySource();

		const expectedResult = new FailedCompanyRequest();

		const result = source.load(Ticker.parse("AAPL"));

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should reject with FailedCompanyRequest when asked for the list", async () => {
		const source = alwaysFailingCompanySource();

		const expectedResult = new FailedCompanyRequest();

		const result = source.listCompanies();

		await expect(result).rejects.toEqual(expectedResult);
	});
});
