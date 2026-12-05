import { describe, expect, it } from "vitest";

import { fakeStockScreenerResults } from "@/test/fixtures/stocks/fake-stock-screener-results";

import {
	MISSING,
	changeTone,
	formatAmount,
	formatMarketCap,
	formatMetric,
	formatNumber,
	formatPercent,
	formatPrice,
	formatRatio,
	formatSignedPercent,
	formatSignedRatio,
} from "./format";

describe("formatNumber", () => {
	it("should write a true minus when the number is negative", () => {
		const expectedResult = "−3.3";

		const result = formatNumber(-3.25);

		expect(result).toBe(expectedResult);
	});

	it("should print no sign when a negative number rounds to zero", () => {
		const expectedResult = "0.0";

		const result = formatNumber(-0.04);

		expect(result).toBe(expectedResult);
	});

	it("should print the requested decimals when a value is present", () => {
		const expectedResult = "0.91";

		const result = formatNumber(0.912, 2);

		expect(result).toBe(expectedResult);
	});

	it("should print a dash when the value is missing", () => {
		const expectedResult = "—";

		const result = formatNumber(null);

		expect(result).toBe(expectedResult);
	});
});

describe("formatPercent", () => {
	it("should write a true minus when the percentage is negative", () => {
		const expectedResult = "−1.5%";

		const result = formatPercent(-1.5);

		expect(result).toBe(expectedResult);
	});

	it("should append a percent sign when a value is present", () => {
		const expectedResult = "3.1%";

		const result = formatPercent(3.1);

		expect(result).toBe(expectedResult);
	});

	it("should print a dash when the value is missing", () => {
		const expectedResult = "—";

		const result = formatPercent(null);

		expect(result).toBe(expectedResult);
	});
});

describe("formatSignedPercent", () => {
	it("should print a plus sign when the change is a gain", () => {
		const expectedResult = "+1.8%";

		const result = formatSignedPercent(1.8);

		expect(result).toBe(expectedResult);
	});

	it("should print a true minus when the change is a loss", () => {
		const expectedResult = "−3.2%";

		const result = formatSignedPercent(-3.2);

		expect(result).toBe(expectedResult);
	});

	it("should print no sign when the change rounds to zero", () => {
		const expectedResult = "0.0%";

		const result = formatSignedPercent(-0.04);

		expect(result).toBe(expectedResult);
	});

	it("should print a dash when the change is missing", () => {
		const expectedResult = "—";

		const result = formatSignedPercent(null);

		expect(result).toBe(expectedResult);
	});
});

describe("formatPrice", () => {
	it("should print dollars with two decimals when given a price", () => {
		const expectedResult = "$172.50";

		const result = formatPrice(172.5);

		expect(result).toBe(expectedResult);
	});
});

describe("formatMarketCap", () => {
	it("should pick the unit that fits each size when given caps across scales", () => {
		const expectedResult = ["$2.65T", "$9.3B", "$48.7M", "$950,000"];

		const result = [2.65e12, 9.3e9, 48.7e6, 950_000].map(formatMarketCap);

		expect(result).toEqual(expectedResult);
	});
});

describe("changeTone", () => {
	it("should classify gains, losses, zero, and missing values when given each", () => {
		const expectedResult = ["positive", "negative", "neutral", "neutral"];

		const result = [2, -2, 0.01, null].map(changeTone);

		expect(result).toEqual(expectedResult);
	});
});

describe("formatMetric", () => {
	const [alfa, , gamma] = fakeStockScreenerResults;

	it("should format the figure when the stock has it", () => {
		const expectedResult = "1.0%";

		const result = formatMetric(alfa.dividendYield, "dividendYield");

		expect(result).toBe(expectedResult);
	});

	it("should format a zero figure when the figure is zero", () => {
		const expectedResult = "0.0%";

		const result = formatMetric(0, "dividendYield");

		expect(result).toBe(expectedResult);
	});

	it("should read as the missing mark when the figure is absent", () => {
		const expectedResult = MISSING;

		const result = formatMetric(gamma.peRatio, "peRatio");

		expect(result).toBe(expectedResult);
	});
});

describe("formatRatio", () => {
	it("should read a fraction as a percentage when the value is a margin", () => {
		const margin = 0.487856;

		const expectedResult = "48.8%";

		const result = formatRatio(margin);

		expect(result).toBe(expectedResult);
	});
});

describe("formatSignedRatio", () => {
	it("should read a fraction as a signed percentage when the value is a gain", () => {
		const growth = 0.150598;

		const expectedResult = "+15.1%";

		const result = formatSignedRatio(growth);

		expect(result).toBe(expectedResult);
	});
});

describe("formatAmount", () => {
	it("should write billions with one decimal when the amount is large", () => {
		const revenue = 59_957_000_000;

		const expectedResult = "60.0B";

		const result = formatAmount(revenue);

		expect(result).toBe(expectedResult);
	});

	it("should write the amount with one decimal when it is under one thousand", () => {
		const amount = 500;

		const expectedResult = "500.0";

		const result = formatAmount(amount);

		expect(result).toBe(expectedResult);
	});

	it("should write trillions with one decimal when the amount is very large", () => {
		const amount = 2_340_000_000_000;

		const expectedResult = "2.3T";

		const result = formatAmount(amount);

		expect(result).toBe(expectedResult);
	});

	it("should write a true minus when the amount is negative", () => {
		const freeCashFlow = -46_892_000_000;

		const expectedResult = "−46.9B";

		const result = formatAmount(freeCashFlow);

		expect(result).toBe(expectedResult);
	});

	it("should print no sign when a negative amount rounds to zero", () => {
		const amount = -0.04;

		const expectedResult = "0.0";

		const result = formatAmount(amount);

		expect(result).toBe(expectedResult);
	});
});
