import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { amountFormat, periodSpan } from "./chartSeries";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);

describe("periodSpan", () => {
	it("should name the one period when the chart has one period", () => {
		const periods = apple.financials.annual.periods.slice(0, 1);

		const expectedResult = "FY2014";

		const result = periodSpan(periods);

		expect(result).toBe(expectedResult);
	});
});

describe("amountFormat", () => {
	it("should write a loss with a true minus and the dollar sign when the currency is USD", () => {
		const amount = -34.8e9;

		const expectedResult = "−$34.8B";

		const result = amountFormat("USD")(amount);

		expect(result).toBe(expectedResult);
	});

	it("should write the euro sign when the currency is EUR", () => {
		const amount = 750e6;

		const expectedResult = "€750.0M";

		const result = amountFormat("EUR")(amount);

		expect(result).toBe(expectedResult);
	});

	it("should write the yen sign when the currency is JPY", () => {
		const amount = 1.5e9;

		const expectedResult = "¥1.5B";

		const result = amountFormat("JPY")(amount);

		expect(result).toBe(expectedResult);
	});
});
