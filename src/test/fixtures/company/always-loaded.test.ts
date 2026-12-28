import { describe, expect, it } from "vitest";

import { MissingCompany } from "../../../lib/company/errors";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { Ticker } from "../../../lib/domain/ticker";
import {
	alwaysLoadedCompanyListSource,
	alwaysLoadedCompanySource,
	alwaysLoadedStatementLayoutSource,
	alwaysLoadedValueOriginSource,
} from "./always-loaded";
import { minimalCompanyFile } from "./minimal-company-file";

/** The company to ask for. The fakes answer the same for every company. */
const FILE = parseCompanyFile(minimalCompanyFile());

describe("alwaysLoadedCompanySource", () => {
	it("should resolve the company of the main ticker when loaded with a fixture ticker", async () => {
		const source = alwaysLoadedCompanySource();

		const expectedResult = "0000789019";

		const result = (await source.load(Ticker.parse("MSFT"))).company.cik;

		expect(result).toBe(expectedResult);
	});

	it("should resolve the company of a second ticker when loaded with GOOG", async () => {
		const source = alwaysLoadedCompanySource();

		const expectedResult = "0001652044";

		const result = (await source.load(Ticker.parse("GOOG"))).company.cik;

		expect(result).toBe(expectedResult);
	});

	it("should reject with MissingCompany when loaded with a ticker of no fixture company", async () => {
		const source = alwaysLoadedCompanySource();
		const ticker = Ticker.parse("MRDN");

		const expectedResult = new MissingCompany(ticker);

		const result = source.load(ticker);

		await expect(result).rejects.toEqual(expectedResult);
	});
});

describe("alwaysLoadedCompanyListSource", () => {
	it("should list the main tickers of the six fixture companies when it lists the companies", async () => {
		const source = alwaysLoadedCompanyListSource();

		const expectedResult = ["AAPL", "MSFT", "AMZN", "NVDA", "META", "GOOGL"];

		const result = (await source.list()).map(({ tickers }) => tickers[0]);

		expect(result).toEqual(expectedResult);
	});
});

describe("alwaysLoadedStatementLayoutSource", () => {
	it("should serve the rows of each template when it reads the layouts", async () => {
		const source = alwaysLoadedStatementLayoutSource();

		const expectedResult = [
			"bank",
			"broker_dealer",
			"industrial",
			"insurer",
			"real_estate",
		];

		const result = Object.keys(await source.layouts()).sort();

		expect(result).toEqual(expectedResult);
	});
});

describe("alwaysLoadedValueOriginSource", () => {
	it("should serve the origins of the fixture when asked for any company", async () => {
		const source = alwaysLoadedValueOriginSource();

		const expectedResult = 4;

		const result = (await source.origins(FILE)).values.length;

		expect(result).toBe(expectedResult);
	});
});
