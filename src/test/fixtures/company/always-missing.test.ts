import { describe, expect, it } from "vitest";

import { MissingCompany } from "../../../lib/company/errors";
import { Ticker } from "../../../lib/domain/ticker";
import { alwaysMissingCompanySource } from "./always-missing";

describe("alwaysMissingCompanySource", () => {
	it("should reject with MissingCompany when loaded with a fixture ticker", async () => {
		const source = alwaysMissingCompanySource();
		const ticker = Ticker.parse("AAPL");

		const expectedResult = new MissingCompany(ticker);

		const result = source.load(ticker);

		await expect(result).rejects.toEqual(expectedResult);
	});
});
