import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import {
	minimalCompanyFile,
	minimalMetrics,
} from "../../../test/fixtures/company/minimal-company-file";
import {
	amountFormat,
	formatPercentTick,
	overviewCards,
	periodSpan,
} from "./overviewCards";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const amazon = parseCompanyFile(goldCompanyFiles.AMZN);

/** The indexes of the points of each series of a card that are derived and hold a value. */
function derivedPoints(
	card: ReturnType<typeof overviewCards>[number],
): number[][] {
	return card.data.series.map(({ points }) =>
		points.flatMap((point, index) =>
			point.derived === true && point.value !== null ? [index] : [],
		),
	);
}

describe("overviewCards", () => {
	it("should number and title the four cards as DESIGN.md §8 does when the view is annual", () => {
		const expectedResult = [
			"1.1 Revenue and Net Income",
			"1.2 Margins",
			"1.3 Revenue Growth",
			"1.4 Free Cash Flow Against Shareholder Returns",
		];

		const result = overviewCards(apple, "annual").map(
			({ number, title }) => `${number} ${title}`,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should name the series of each card when the view is annual", () => {
		const expectedResult = [
			["Revenue", "Net income"],
			["Gross margin", "Operating margin", "Net margin"],
			["Revenue growth"],
			["Free cash flow", "Repurchases and dividends"],
		];

		const result = overviewCards(apple, "annual").map(({ data }) =>
			data.series.map(({ name }) => name),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should show every fiscal year and name the currency when the view is annual", () => {
		const expectedResult = {
			periods: 13,
			caption: "FY2014 to FY2026 · USD",
			label: "Revenue and net income, FY2014 to FY2026",
		};

		const [card] = overviewCards(apple, "annual");
		const result = {
			periods: card.data.periods.length,
			caption: card.caption,
			label: card.label,
		};

		expect(result).toEqual(expectedResult);
	});

	it("should show the latest 20 quarters when the view is quarterly", () => {
		const expectedResult = {
			periods: 20,
			caption: "Q1 FY2022 to Q4 FY2026 · USD",
		};

		const [card] = overviewCards(apple, "quarterly");
		const result = {
			periods: card.data.periods.length,
			caption: card.caption,
		};

		expect(result).toEqual(expectedResult);
	});

	it("should name the measure of a ratio card in its caption when the card shows percents", () => {
		const expectedResult = [
			"FY2014 to FY2026 · share of revenue",
			"FY2014 to FY2026 · against the period a year before",
		];

		const result = overviewCards(apple, "annual")
			.slice(1, 3)
			.map(({ caption }) => caption);

		expect(result).toEqual(expectedResult);
	});

	it("should show no revenue growth in the first fiscal year when the file has no year before it", () => {
		const expectedResult = null;

		const result = overviewCards(apple, "annual")[2].data.series[0].points[0]
			.value;

		expect(result).toBe(expectedResult);
	});

	it("should draw the latest period of revenue growth alone in primary when the card is 1.3", () => {
		const expectedResult = [false, false, true, false];

		const result = overviewCards(apple, "annual").map(
			({ emphasizesLatest }) => emphasizesLatest,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should mark the derived fourth quarters of revenue and net income when the view is quarterly", () => {
		const expectedResult = [
			[3, 7, 11, 15, 19],
			[3, 7, 11, 15, 19],
		];

		const result = derivedPoints(overviewCards(apple, "quarterly")[0]);

		expect(result).toEqual(expectedResult);
	});

	it("should mark a free cash flow derived when a cash flow line of the quarter is derived", () => {
		const expectedResult = [
			1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15, 17, 18, 19,
		];

		const result = derivedPoints(overviewCards(apple, "quarterly")[3])[0];

		expect(result).toEqual(expectedResult);
	});

	it("should mark only the derived quarters of the gross margin when the company files no gross profit", () => {
		const expectedResult = [0, 4, 8, 12, 16];

		const result = derivedPoints(overviewCards(amazon, "quarterly")[1])[0];

		expect(result).toEqual(expectedResult);
	});

	it("should mark no value derived when the view is annual and the file derives the gross profit", () => {
		const expectedResult = [[], [], []];

		const result = derivedPoints(overviewCards(amazon, "annual")[1]);

		expect(result).toEqual(expectedResult);
	});

	it("should name only the unit when the file holds no quarters", () => {
		const json = minimalCompanyFile();
		json.financials.quarterly = {
			period_ends: [],
			lines: { Revenue: [] },
			derived: { Revenue: [] },
			metrics: minimalMetrics(0),
		};
		const file = parseCompanyFile(json);

		const expectedResult = {
			caption: "USD",
			label: "Revenue and net income",
		};

		const [card] = overviewCards(file, "quarterly");
		const result = { caption: card.caption, label: card.label };

		expect(result).toEqual(expectedResult);
	});
});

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
