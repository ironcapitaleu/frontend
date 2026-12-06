import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import {
	perShareFormat,
	returnsToFreeCashFlow,
	shareholderReturnsCards,
} from "./shareholderReturnsCards";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const amazon = parseCompanyFile(goldCompanyFiles.AMZN);

/** Returns the card numbered `number` of `cards`. */
function cardOf(
	cards: ReturnType<typeof shareholderReturnsCards>,
	number: string,
) {
	const card = cards.find((each) => each.number === number);
	if (card === undefined) throw new Error(`No card ${number}`);
	return card;
}

/** Returns the values of the first series of `card`. */
function valuesOf(card: ReturnType<typeof cardOf>) {
	return card.data.series[0].points.map(({ value }) => value);
}

describe("shareholderReturnsCards", () => {
	it("should number and title the four cards as DESIGN.md §8 does when the file is Apple's", () => {
		const expectedResult = [
			"4.1 Repurchases and Dividends",
			"4.2 Shareholder Returns as a Share of Free Cash Flow",
			"4.3 Diluted Earnings per Share",
			"4.4 Change in Shares Outstanding",
		];

		const result = shareholderReturnsCards(apple).map(
			({ number, title }) => `${number} ${title}`,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should stack repurchases and dividends when the company reports both lines", () => {
		const expectedResult = {
			layout: "stacked",
			series: ["Share repurchases", "Dividends paid"],
		};

		const card = cardOf(shareholderReturnsCards(apple), "4.1");
		const result = {
			layout: card.layout,
			series: card.data.series.map(({ name }) => name),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should draw repurchases alone when the company reports no dividends paid line", () => {
		const expectedResult = ["Share repurchases"];

		const result = cardOf(
			shareholderReturnsCards(amazon),
			"4.1",
		).data.series.map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should name the fiscal years and the currency in the caption of card 4.1 when the file is Apple's", () => {
		const expectedResult = "FY2014 to FY2026 · USD";

		const result = cardOf(shareholderReturnsCards(apple), "4.1").caption;

		expect(result).toBe(expectedResult);
	});

	it("should draw the latest year of card 4.3 in primary when the file is Apple's", () => {
		const expectedResult = true;

		const result = cardOf(
			shareholderReturnsCards(apple),
			"4.3",
		).emphasizesLatest;

		expect(result).toBe(expectedResult);
	});

	it("should name the unit and the split adjustment in the caption of card 4.3 when the file is Apple's", () => {
		const expectedResult =
			"FY2014 to FY2026 · USD per share · adjusted for splits";

		const result = cardOf(shareholderReturnsCards(apple), "4.3").caption;

		expect(result).toBe(expectedResult);
	});

	it("should emphasize no latest year on cards 4.1, 4.2, and 4.4 when the file is Apple's", () => {
		const expectedResult = [false, false, false];

		const result = shareholderReturnsCards(apple)
			.filter(({ number }) => number !== "4.3")
			.map(({ emphasizesLatest }) => emphasizesLatest);

		expect(result).toEqual(expectedResult);
	});

	it("should write the diluted earnings per share with the symbol when the tooltip shows Apple's latest year", () => {
		const expectedResult = "$8.98";

		const card = cardOf(shareholderReturnsCards(apple), "4.3");
		const [series] = card.data.series;
		const latest = series.points[series.points.length - 1].value ?? Number.NaN;
		const result = series.format(latest);

		expect(result).toBe(expectedResult);
	});

	it("should give the change in shares against the year before when the file holds both year-end dates", () => {
		const json = minimalCompanyFile();
		json.shares = {
			period_ends: ["2025-01-26", "2026-01-25"],
			shares_outstanding: [1000, 1250],
			split_factor: [1, 1],
		};

		const expectedResult = [null, 0.25];

		const result = valuesOf(
			cardOf(shareholderReturnsCards(parseCompanyFile(json)), "4.4"),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should leave the first fiscal year of card 4.4 empty when the file is Apple's", () => {
		const expectedResult = null;

		const [result] = valuesOf(cardOf(shareholderReturnsCards(apple), "4.4"));

		expect(result).toBe(expectedResult);
	});

	it("should write a fall in shares with a true minus and a sign when the tooltip shows card 4.4", () => {
		const expectedResult = "−3.2%";

		const [series] = cardOf(shareholderReturnsCards(apple), "4.4").data.series;
		const result = series.format(-0.032);

		expect(result).toBe(expectedResult);
	});
});

describe("returnsToFreeCashFlow", () => {
	it("should divide shareholder returns by free cash flow when both are reported and free cash flow is above zero", () => {
		const expectedResult = [7 / 5, 8 / 6];

		const result = returnsToFreeCashFlow(
			parseCompanyFile(minimalCompanyFile()).financials.annual,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give null when free cash flow is not above zero", () => {
		const json = minimalCompanyFile();
		json.financials.annual.metrics.free_cash_flow = [0, -6];

		const expectedResult = [null, null];

		const result = returnsToFreeCashFlow(
			parseCompanyFile(json).financials.annual,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give null when free cash flow is missing", () => {
		const json = minimalCompanyFile();
		json.financials.annual.metrics.free_cash_flow = [null, 6];

		const expectedResult = [null, 8 / 6];

		const result = returnsToFreeCashFlow(
			parseCompanyFile(json).financials.annual,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give null when shareholder returns are missing", () => {
		const json = minimalCompanyFile();
		json.financials.annual.metrics.shareholder_returns = [null, 8];

		const expectedResult = [null, 8 / 6];

		const result = returnsToFreeCashFlow(
			parseCompanyFile(json).financials.annual,
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("perShareFormat", () => {
	it("should write a loss per share with a true minus and two decimals when the currency is USD", () => {
		const expectedResult = "−$0.27";

		const result = perShareFormat("USD")(-0.27);

		expect(result).toBe(expectedResult);
	});
});
