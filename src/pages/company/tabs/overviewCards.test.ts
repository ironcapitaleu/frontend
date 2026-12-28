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
import { noOperatingIncomeCompanyFile } from "../../../test/fixtures/company/no-operating-income-company-file";
import { travelersCompanyFile } from "../../../test/fixtures/company/template-company-files";
import { totalDebtCompanyFile } from "../../../test/fixtures/company/total-debt-company-file";
import {
	formatShares,
	overviewCards,
	RETURN_BOUNDS,
	splitNote,
} from "./overviewCards";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const bank = parseCompanyFile(bankCompanyFile());
const bankWithoutPretaxIncome = parseCompanyFile(
	bankCompanyFile(["PretaxIncome"]),
);
const bankWithoutRevenue = parseCompanyFile(bankCompanyFile(["Revenue"]));
const amazon = parseCompanyFile(goldCompanyFiles.AMZN);
const nvidia = parseCompanyFile(goldCompanyFiles.NVDA);
const meta = parseCompanyFile(goldCompanyFiles.META);
const totalDebt = parseCompanyFile(totalDebtCompanyFile());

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

	it("should number and title the eight cards as DESIGN.md §8 does when the view is annual", () => {
		const expectedResult = [
			"1.1 Revenue and Net Income",
			"1.2 Margins",
			"1.3 Revenue Growth",
			"1.4 Free Cash Flow Against Shareholder Returns",
			"1.5 Cash and Investments Against Long-Term Debt",
			"1.6 Common Shares Outstanding",
			"1.7 Research and Development",
			"1.8 Return on Equity and Assets",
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
			["Return on equity", "Return on assets", "Return on tangible equity"],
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
		const expectedResult = [
			false,
			false,
			true,
			false,
			false,
			false,
			false,
			false,
		];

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

	it.each(["annual", "quarterly"] as const)(
		"should draw the total long-term debt of every period on card 1.5 when the long-term part ends early and the view is %s",
		(view) => {
			const expectedResult = {
				name: "Total long-term debt",
				values: apple.financials[view]
					.line("LongTermDebtIncludingCurrentMaturities")
					.slice(-3),
			};

			const debt = cardOf(totalDebt, view, "1.5").data.series[1];
			const result = {
				name: debt.name,
				values: debt.points.slice(-3).map(({ value }) => value),
			};

			expect(result).toEqual(expectedResult);
		},
	);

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

/** The minimal company file with `lines` in its annual block of two fiscal years, which end at `periodEnds`. */
function fileWith(
	lines: Record<string, (number | null)[]>,
	periodEnds = ["2025-01-26", "2026-01-25"],
) {
	const json = minimalCompanyFile();
	return parseCompanyFile({
		...json,
		financials: {
			...json.financials,
			annual: {
				...json.financials.annual,
				period_ends: periodEnds,
				lines,
				metrics: minimalMetrics(periodEnds.length),
			},
		},
	});
}

/** The return on equity and the return on assets of `file` in its second fiscal year. */
function latestReturns(file: ReturnType<typeof parseCompanyFile>) {
	return cardOf(file, "annual", "1.8")
		.data.series.slice(0, 2)
		.map(({ points }) => points[1].value);
}

/** The return on tangible equity of `file` in its second fiscal year. */
function returnOnTangibleEquity(file: ReturnType<typeof parseCompanyFile>) {
	return cardOf(file, "annual", "1.8").data.series[2].points[1].value;
}

describe("overviewCards card 1.8", () => {
	it("should divide the net income by the average balance of the year when the file has every input", () => {
		const file = fileWith({
			NetIncome: [10, 30],
			Equity: [100, 200],
			Assets: [200, 400],
		});

		const expectedResult = [0.2, 0.1];

		const result = latestReturns(file);

		expect(result).toEqual(expectedResult);
	});

	it("should give returns below zero when the company has a loss", () => {
		const file = fileWith({
			NetIncome: [10, -30],
			Equity: [100, 200],
			Assets: [200, 400],
		});

		const expectedResult = [-0.2, -0.1];

		const result = latestReturns(file);

		expect(result).toEqual(expectedResult);
	});

	it("should give no return on equity when the average equity is below zero", () => {
		const file = fileWith({
			NetIncome: [10, 30],
			Equity: [50, -150],
			Assets: [200, 400],
		});

		const expectedResult = [null, 0.1];

		const result = latestReturns(file);

		expect(result).toEqual(expectedResult);
	});

	it("should give no return on equity when the average equity is zero", () => {
		const file = fileWith({
			NetIncome: [10, 30],
			Equity: [50, -50],
			Assets: [200, 400],
		});

		const expectedResult = [null, 0.1];

		const result = latestReturns(file);

		expect(result).toEqual(expectedResult);
	});

	it("should give no return when the net income of the year is missing", () => {
		const file = fileWith({
			NetIncome: [10, null],
			Equity: [100, 200],
			Assets: [200, 400],
		});

		const expectedResult = [null, null];

		const result = latestReturns(file);

		expect(result).toEqual(expectedResult);
	});

	it("should give no return on assets when the assets at the start of the year are missing", () => {
		const file = fileWith({
			NetIncome: [10, 30],
			Equity: [100, 200],
			Assets: [null, 400],
		});

		const expectedResult = [0.2, null];

		const result = latestReturns(file);

		expect(result).toEqual(expectedResult);
	});

	it("should give no return in the first fiscal year when the file has no balance before it", () => {
		const expectedResult = [null, null, null];

		const result = cardOf(apple, "annual", "1.8").data.series.map(
			({ points }) => points[0].value,
		);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		[
			"no return when the year before ended more than a year earlier",
			"2024-12-31",
			"2026-06-30",
			[null, null],
		],
		[
			"no return when the year before ended less than a year earlier",
			"2025-12-31",
			"2026-06-30",
			[null, null],
		],
		[
			"both returns when the year has 53 weeks",
			"2022-09-24",
			"2023-09-30",
			[0.2, 0.1],
		],
	])("should give %s", (_case, before, end, expectedResult) => {
		const file = fileWith(
			{ NetIncome: [10, 30], Equity: [100, 200], Assets: [200, 400] },
			[before, end],
		);

		const result = latestReturns(file);

		expect(result).toEqual(expectedResult);
	});

	it("should take goodwill and intangible assets off the equity when the return is on tangible equity", () => {
		const file = fileWith({
			NetIncome: [10, 30],
			Equity: [100, 200],
			Goodwill: [30, 40],
			IntangibleAssets: [10, 20],
		});

		const expectedResult = 0.3;

		const result = returnOnTangibleEquity(file);

		expect(result).toBe(expectedResult);
	});

	it("should count goodwill and intangible assets as zero when the file holds neither", () => {
		const file = fileWith({ NetIncome: [10, 30], Equity: [100, 200] });

		const expectedResult = 0.2;

		const result = returnOnTangibleEquity(file);

		expect(result).toBe(expectedResult);
	});

	it("should give no return on tangible equity when goodwill is above the equity", () => {
		const file = fileWith({
			NetIncome: [10, 30],
			Equity: [100, 200],
			Goodwill: [150, 250],
		});

		const expectedResult = null;

		const result = returnOnTangibleEquity(file);

		expect(result).toBe(expectedResult);
	});

	it("should give no return on tangible equity when the equity is missing", () => {
		const file = fileWith({ NetIncome: [10, 30], Equity: [null, 200] });

		const expectedResult = null;

		const result = returnOnTangibleEquity(file);

		expect(result).toBe(expectedResult);
	});

	it("should name the years without goodwill or intangible assets when the file leaves them out", () => {
		const expectedResult =
			"Tangible equity is the equity less goodwill and intangible assets. The company file has no goodwill for FY2018 to FY2026, and no intangible assets for FY2018 to FY2024. The return on tangible equity counts a missing value as zero.";

		const result = cardOf(apple, "annual", "1.8").note;

		expect(result).toBe(expectedResult);
	});

	it("should name each run of years apart when goodwill is missing in years that do not touch", () => {
		const file = fileWith(
			{
				NetIncome: [10, 10, 10, 10, 10],
				Equity: [100, 100, 100, null, 100],
				Goodwill: [null, 10, null, null, 10],
				IntangibleAssets: [5, 5, 5, 5, 5],
			},
			["2022-01-30", "2023-01-29", "2024-01-28", "2025-01-26", "2026-01-25"],
		);

		const expectedResult =
			"Tangible equity is the equity less goodwill and intangible assets. The company file has no goodwill for FY2022 and FY2024. The return on tangible equity counts a missing value as zero.";

		const result = cardOf(file, "annual", "1.8").note;

		expect(result).toBe(expectedResult);
	});

	it("should name the years without a return when goodwill is above the equity", () => {
		const file = fileWith({
			NetIncome: [10, 30],
			Equity: [100, 200],
			Goodwill: [150, 250],
			IntangibleAssets: [5, 5],
		});

		const expectedResult =
			"Tangible equity is the equity less goodwill and intangible assets. The return on tangible equity has no value for FY2026, because the average tangible equity is not above zero.";

		const result = cardOf(file, "annual", "1.8").note;

		expect(result).toBe(expectedResult);
	});

	it("should say only what tangible equity is when the file holds goodwill and intangible assets for every year", () => {
		const expectedResult =
			"Tangible equity is the equity less goodwill and intangible assets.";

		const result = cardOf(nvidia, "annual", "1.8").note;

		expect(result).toBe(expectedResult);
	});

	it("should span both columns when the card is 1.8", () => {
		const expectedResult = 2;

		const result = cardOf(apple, "annual", "1.8").span;

		expect(result).toBe(expectedResult);
	});

	it("should bound the axis when the card is 1.8", () => {
		const expectedResult = RETURN_BOUNDS;

		const result = cardOf(apple, "annual", "1.8").bounds;

		expect(result).toEqual(expectedResult);
	});

	it("should keep every fiscal year on card 1.8 when the view is quarterly", () => {
		const expectedResult = cardOf(apple, "annual", "1.8").data.periods;

		const result = cardOf(apple, "quarterly", "1.8").data.periods;

		expect(result).toEqual(expectedResult);
	});

	it("should say that the returns are annual only when the view is quarterly", () => {
		const expectedResult =
			"Annual only, FY2014 to FY2026 · net income over the average balance of the year";

		const result = cardOf(apple, "quarterly", "1.8").caption;

		expect(result).toBe(expectedResult);
	});

	it("should name only the view and the measure when the file holds no fiscal years", () => {
		const json = minimalCompanyFile();
		const file = parseCompanyFile({
			...json,
			financials: {
				...json.financials,
				annual: {
					period_ends: [],
					lines: {},
					derived: {},
					metrics: minimalMetrics(0),
				},
			},
		});

		const expectedResult = {
			caption: "Annual only · net income over the average balance of the year",
			label: "Return on equity, on assets, and on tangible equity",
		};

		const card = cardOf(file, "annual", "1.8");
		const result = { caption: card.caption, label: card.label };

		expect(result).toEqual(expectedResult);
	});

	it("should add the net income and every balance to the Data table when the card is 1.8", () => {
		const expectedResult = [
			"Net income",
			"Equity",
			"Assets",
			"Goodwill",
			"Intangible assets",
		];

		const result = cardOf(apple, "annual", "1.8").tableSeries.map(
			({ name }) => name,
		);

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
		"should name a margin in the caption only if it stands alone when the bank has %s",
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

describe("the note of card 1.2", () => {
	it("should say that the year of the report has no operating margin when the annual report shows no operating income", () => {
		const file = parseCompanyFile(noOperatingIncomeCompanyFile());

		const expectedResult =
			"The latest annual report shows no operating income, so the year of that report has no operating margin.";

		const result = cardOf(file, "annual", "1.2").note;

		expect(result).toBe(expectedResult);
	});

	it("should say that the year of the report has no operating margin when an insurer reports no operating income", () => {
		const { not_reported } = noOperatingIncomeCompanyFile();

		const expectedResult =
			"The latest annual report shows no operating income, so the year of that report has no operating margin.";

		const result = cardOf(
			parseCompanyFile({ ...(travelersCompanyFile as object), not_reported }),
			"annual",
			"1.2",
		).note;

		expect(result).toBe(expectedResult);
	});

	it("should be empty when the file does not say why the value is missing", () => {
		const { not_reported: _, ...json } = noOperatingIncomeCompanyFile();

		const expectedResult = null;

		const result = cardOf(parseCompanyFile(json), "annual", "1.2").note;

		expect(result).toBe(expectedResult);
	});

	it("should be empty when a bank reports no operating income", () => {
		const { not_reported } = noOperatingIncomeCompanyFile();

		const expectedResult = null;

		const result = cardOf(
			parseCompanyFile({ ...bankCompanyFile(), not_reported }),
			"annual",
			"1.2",
		).note;

		expect(result).toBe(expectedResult);
	});
});
