import { describe, expect, it } from "vitest";

import type { ShareCount } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import type { IsoDate } from "../../../lib/company/types";
import { bankCompanyFile } from "../../../test/fixtures/company/bank-company-file";
import { classesOnlyCompanyFile } from "../../../test/fixtures/company/classes-only-company-file";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import {
	minimalCompanyFile,
	minimalMetrics,
} from "../../../test/fixtures/company/minimal-company-file";
import { formatShares, overviewCards, splitNote } from "./overviewCards";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const bank = parseCompanyFile(bankCompanyFile());
const bankWithoutPretaxIncome = parseCompanyFile(
	bankCompanyFile(["PretaxIncome"]),
);
const bankWithoutRevenue = parseCompanyFile(bankCompanyFile(["Revenue"]));
const amazon = parseCompanyFile(goldCompanyFiles.AMZN);
const nvidia = parseCompanyFile(goldCompanyFiles.NVDA);
const meta = parseCompanyFile(goldCompanyFiles.META);

/** One balance sheet date a year from `firstYear`, with each split factor of `factors`. */
function shareCounts(
	firstYear: number,
	factors: readonly number[],
): ShareCount[] {
	return factors.map((splitFactor, index) => ({
		period: {
			endsOn: `${firstYear + index}-12-31` as IsoDate,
			label: `Q4 FY${firstYear + index}`,
		},
		sharesOutstanding: 100,
		splitFactor,
	}));
}

/** Returns the card of `number` among the cards of `file` in `view`. */
function cardOf(
	file: ReturnType<typeof parseCompanyFile>,
	view: "annual" | "quarterly",
	number: string,
) {
	const card = overviewCards(file, view).find((each) => each.number === number);
	if (card === undefined) throw new Error(`No card ${number}`);
	return card;
}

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
	it("should say on card 1.6 that the company files classes only when it files no total for the latest quarter", () => {
		const file = parseCompanyFile(classesOnlyCompanyFile());

		const expectedResult =
			"The company files no total for the latest quarter, only its classes.";

		const result = cardOf(file, "annual", "1.6").note;

		expect(result).toBe(expectedResult);
	});

	it("should number and title the seven cards as DESIGN.md §8 does when the view is annual", () => {
		const expectedResult = [
			"1.1 Revenue and Net Income",
			"1.2 Margins",
			"1.3 Revenue Growth",
			"1.4 Free Cash Flow Against Shareholder Returns",
			"1.5 Cash and Investments Against Long-Term Debt",
			"1.6 Common Shares Outstanding",
			"1.7 Research and Development",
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
			["Cash and investments", "Long-term debt"],
			["Common shares"],
			["R&D share of revenue"],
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
		const expectedResult = [false, false, true, false, false, false, false];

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

	it("should say that card 1.5 shows each period end when the view is annual", () => {
		const expectedResult = "At each period end, FY2014 to FY2026 · USD";

		const result = cardOf(apple, "annual", "1.5").caption;

		expect(result).toBe(expectedResult);
	});

	it("should leave the debt bar of a year out when the file has no long-term debt for it", () => {
		const expectedResult = [0, 1, 2, 3, 4, 5, 6];

		const result = cardOf(meta, "annual", "1.5").data.series[1].points.flatMap(
			(point, index) => (point.value === null ? [index] : []),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should mark no cash or debt value derived when the view is quarterly", () => {
		const expectedResult = [[], []];

		const result = derivedPoints(cardOf(apple, "quarterly", "1.5"));

		expect(result).toEqual(expectedResult);
	});

	it("should show the shares at every balance sheet date when the view is annual", () => {
		const expectedResult = apple.shares.length;

		const result = cardOf(apple, "annual", "1.6").data.periods.length;

		expect(result).toBe(expectedResult);
	});

	it("should show the same shares card when the view is quarterly", () => {
		const expectedResult = cardOf(nvidia, "annual", "1.6").data.periods;

		const result = cardOf(nvidia, "quarterly", "1.6").data.periods;

		expect(result).toEqual(expectedResult);
	});

	it("should name the balance sheet dates and the unit in the caption when the card is 1.6", () => {
		const expectedResult =
			"Every balance sheet date, Q3 FY2014 to Q4 FY2026 · shares, adjusted for stock splits";

		const result = cardOf(apple, "annual", "1.6").caption;

		expect(result).toBe(expectedResult);
	});

	it("should name only the dates and the unit of card 1.6 when the file holds no share counts", () => {
		const json = minimalCompanyFile();
		json.shares = { period_ends: [], shares_outstanding: [], split_factor: [] };
		const file = parseCompanyFile(json);

		const expectedResult = {
			caption: "Every balance sheet date · shares, adjusted for stock splits",
			label: "Common shares outstanding",
		};

		const card = cardOf(file, "annual", "1.6");
		const result = { caption: card.caption, label: card.label };

		expect(result).toEqual(expectedResult);
	});

	it("should let the axis of the shares leave out zero when the card is 1.6", () => {
		const expectedResult = false;

		const result = cardOf(apple, "annual", "1.6").holdsZero;

		expect(result).toBe(expectedResult);
	});

	it("should name Apple's split under the shares when the file shows one split", () => {
		const expectedResult =
			"Values before the 4-for-1 split of 2020 are restated on the new basis.";

		const result = cardOf(apple, "annual", "1.6").note;

		expect(result).toBe(expectedResult);
	});

	it("should name no split under the shares when the file shows none", () => {
		const expectedResult = null;

		const result = cardOf(meta, "annual", "1.6").note;

		expect(result).toBe(expectedResult);
	});

	it("should add the R&D expense and the revenue to the Data table when the card is 1.7", () => {
		const expectedResult = ["Research and development", "Revenue"];

		const result = cardOf(apple, "annual", "1.7").tableSeries.map(
			({ name }) => name,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should write the rows of the Data table of card 1.7 as amounts when the view is annual", () => {
		const expectedResult = ["$45.8B", "$478.8B"];

		const result = cardOf(apple, "annual", "1.7").tableSeries.map(
			({ points, format }) => format(points[points.length - 1].value ?? 0),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give card 1.7 no R&D share when the company reports no R&D", () => {
		const expectedResult: unknown[] = [];

		const result = cardOf(amazon, "annual", "1.7").data.series[0].points.filter(
			({ value }) => value !== null,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should mark the R&D share and its Data rows derived when the R&D line of the quarter is derived", () => {
		const expectedResult = [
			[3, 7, 11, 15, 19],
			[3, 7, 11, 15, 19],
			[3, 7, 11, 15, 19],
		];

		const card = cardOf(apple, "quarterly", "1.7");
		const result = derivedPoints({
			...card,
			data: {
				...card.data,
				series: [...card.data.series, ...card.tableSeries],
			},
		});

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

describe("splitNote", () => {
	it("should name both of NVIDIA's splits in order when the file shows two splits", () => {
		const expectedResult =
			"Values before the 4-for-1 split of 2021 and the 10-for-1 split of 2024 are restated on the new basis.";

		const result = splitNote(nvidia.shares);

		expect(result).toBe(expectedResult);
	});

	it("should list three splits with commas when the file shows three splits", () => {
		const shares = shareCounts(2020, [8, 4, 2, 1]);

		const expectedResult =
			"Values before the 2-for-1 split of 2021, the 2-for-1 split of 2022, and the 2-for-1 split of 2023 are restated on the new basis.";

		const result = splitNote(shares);

		expect(result).toBe(expectedResult);
	});

	it("should write a reverse split as one for many when the factor grows", () => {
		const shares = shareCounts(2024, [0.1, 1]);

		const expectedResult =
			"Values before the 1-for-10 split of 2025 are restated on the new basis.";

		const result = splitNote(shares);

		expect(result).toBe(expectedResult);
	});

	it("should write a split of three for two when the factor falls by a third", () => {
		const shares = shareCounts(2024, [1.5, 1]);

		const expectedResult =
			"Values before the 3-for-2 split of 2025 are restated on the new basis.";

		const result = splitNote(shares);

		expect(result).toBe(expectedResult);
	});
});

describe("formatShares", () => {
	it("should write two decimals when the count is in billions", () => {
		const count = 14_530_000_000;

		const expectedResult = "14.53B";

		const result = formatShares(count);

		expect(result).toBe(expectedResult);
	});
});

describe("card 1.2", () => {
	it.each([
		["one margin", bankWithoutPretaxIncome, "Net margin, share of revenue"],
		["two margins", bank, "share of revenue"],
	] as const)(
		"should end the caption with the name of a margin that stands alone when the bank has %s",
		(_name, file, expectedResult) => {
			const result = cardOf(file, "annual", "1.2").caption.split(" · ")[1];

			expect(result).toBe(expectedResult);
		},
	);

	it("should name the margin for a screen reader when it stands alone", () => {
		const expectedResult = "Net margin, FY2014 to FY2026";

		const result = cardOf(bankWithoutPretaxIncome, "annual", "1.2").label;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["a bank", bank, ["Pretax margin", "Net margin"]],
		[
			"a bank without an income before tax",
			bankWithoutPretaxIncome,
			["Net margin"],
		],
		[
			"a bank without revenue",
			bankWithoutRevenue,
			["Pretax margin", "Net margin"],
		],
		["Apple", apple, ["Gross margin", "Operating margin", "Net margin"]],
	] as const)(
		"should show the margins that fit the company when the file is that of %s",
		(_name, file, expectedResult) => {
			const result = cardOf(file, "annual", "1.2").data.series.map(
				({ name }) => name,
			);

			expect(result).toEqual(expectedResult);
		},
	);
});
