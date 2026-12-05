import { describe, expect, it } from "vitest";

import { alwaysLoadedScreenerSource } from "./always-loaded";

describe("alwaysLoadedScreenerSource", () => {
	it("should resolve the tickers of the six fixture companies when loaded", async () => {
		const source = alwaysLoadedScreenerSource();

		const expectedResult = ["AAPL", "MSFT", "AMZN", "NVDA", "META", "GOOGL"];

		const result = (await source.load()).rows.map((row) => row.ticker);

		expect(result).toEqual(expectedResult);
	});
});
