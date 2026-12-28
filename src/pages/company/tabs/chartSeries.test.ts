import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import {
	amountFormat,
	cardText,
	formatPercentTick,
	hasValues,
	periodSpan,
} from "./chartSeries";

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

describe("formatPercentTick", () => {
	it("should write a whole percent with a true minus when the tick is negative", () => {
		const tick = -0.1;

		const expectedResult = "−10%";

		const result = formatPercentTick(tick);

		expect(result).toBe(expectedResult);
	});

	it("should write a half percent when the tick falls between whole percents", () => {
		const tick = 0.005;

		const expectedResult = "0.5%";

		const result = formatPercentTick(tick);

		expect(result).toBe(expectedResult);
	});
});

describe("cardText", () => {
	it("should join the span and the unit in the caption, and the name and the span in the label, when the span is not empty", () => {
		const expectedResult = {
			caption: "FY2014 to FY2026 · USD",
			label: "Diluted earnings per share, FY2014 to FY2026",
		};

		const result = cardText(
			"FY2014 to FY2026",
			"Diluted earnings per share",
			"USD",
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the unit alone in the caption and the name alone in the label when the span is empty", () => {
		const expectedResult = {
			caption: "USD",
			label: "Diluted earnings per share",
		};

		const result = cardText("", "Diluted earnings per share", "USD");

		expect(result).toEqual(expectedResult);
	});
});

describe("hasValues", () => {
	it.each([
		["one value is zero", [null, 0], true],
		["each value is missing", [null, null], false],
	])(
		"should say whether the chart draws a value when %s",
		(_, values, drawn) => {
			const series = [{ points: values.map((value) => ({ value })) }];

			const expectedResult = drawn;

			const result = hasValues({ series });

			expect(result).toBe(expectedResult);
		},
	);
});
