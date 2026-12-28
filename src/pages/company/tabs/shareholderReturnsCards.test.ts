import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { annualOnlyCompanyFile } from "../../../test/fixtures/company/annual-only-company-file";
import { classesOnlyCompanyFile } from "../../../test/fixtures/company/classes-only-company-file";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import { shareChoices } from "./shareChoices";
import {
	returnsToFreeCashFlow,
	shareholderReturnsCards,
} from "./shareholderReturnsCards";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);

/** Returns the cards of a minimal file whose shares are `counts`, one quarter apart. */
function cardsWithShares(counts: number[]) {
	const json = minimalCompanyFile();
	json.shares = {
		period_ends: ["2025-06-28", "2025-09-27", "2025-12-27"].slice(
			0,
			counts.length,
		),
		shares_outstanding: counts,
		split_factor: counts.map(() => 1),
	};
	return shareholderReturnsCards(parseCompanyFile(json));
}

describe("shareholderReturnsCards", () => {
	it("should compare each year with the year before on card 4.1 when the company has no quarters", () => {
		const file = parseCompanyFile(annualOnlyCompanyFile("EUR"));

		const expectedResult = {
			caption: "FY2014 to FY2026 · year ends · adjusted for splits",
			changeTitle: "Change against the year before",
			changes: 12,
		};

		const { shareCount } = shareholderReturnsCards(file);
		const result = {
			caption: shareCount.caption,
			changeTitle: shareCount.changeTitle,
			changes: shareCount.changes.series[0].points.filter(
				({ value }) => value !== null,
			).length,
		};

		expect(result).toEqual(expectedResult);
	});

	it("should name no class in the texts of cards 4.1 and 4.2 when the older total is chosen", () => {
		const file = parseCompanyFile(
			classesOnlyCompanyFile(undefined, [1860, 1870]),
		);
		const choice = shareChoices(file)?.at(-1);

		const expectedResult = [
			"Common shares outstanding, Q4 FY2024 to Q1 FY2025",
			"shares",
		];

		const { shareCount, shareBridge } = shareholderReturnsCards(file, choice);
		const result = [shareCount.label, shareBridge.unit];

		expect(result).toEqual(expectedResult);
	});

	it("should name the class in the texts of cards 4.1 and 4.2 when a class is chosen", () => {
		const file = parseCompanyFile(classesOnlyCompanyFile());
		const choice = shareChoices(file)?.[0];

		const expectedResult = [
			"Shares outstanding of Class B, Q4 FY2024 to Q3 FY2025",
			"Change against the quarter before. Shares outstanding of Class B, Q4 FY2024 to Q3 FY2025",
			"shares of Class B",
		];

		const { shareCount, shareBridge } = shareholderReturnsCards(file, choice);
		const result = [shareCount.label, shareCount.changeLabel, shareBridge.unit];

		expect(result).toEqual(expectedResult);
	});

	it("should number and title the four cards as DESIGN.md §8 does when the file is Apple's", () => {
		const expectedResult = [
			"4.1 Common Shares Outstanding",
			"4.2 Share Count Bridge",
			"4.3 Repurchases vs Stock-Based Compensation",
			"4.4 Free Cash Flow vs Cash Returned",
		];

		const cards = shareholderReturnsCards(apple);
		const result = [
			cards.shareCount,
			cards.shareBridge,
			cards.repurchasesVsCompensation,
			cards.cashReturned,
		].map(({ number, title }) => `${number} ${title}`);

		expect(result).toEqual(expectedResult);
	});

	it("should give the change against the quarter before when the file holds two quarter ends", () => {
		const expectedResult = [null, 0.25];

		const result = cardsWithShares([
			1000, 1250,
		]).shareCount.changes.series[0].points.map(({ value }) => value);

		expect(result).toEqual(expectedResult);
	});

	it("should name the change in shares in the detail of a change when the count falls", () => {
		const expectedResult = "−553.0M shares";

		const result = cardsWithShares([15_000_000_000, 14_447_000_000]).shareCount
			.changes.series[0].points[1].detail;

		expect(result).toBe(expectedResult);
	});

	it("should write the shares outstanding in full when the tooltip shows a quarter", () => {
		const expectedResult = "14,532,259,000";

		const result = cardsWithShares([1]).shareCount.levels.series[0].format(
			14_532_259_000,
		);

		expect(result).toBe(expectedResult);
	});

	it("should name the quarters and the split adjustment in the caption of card 4.1 when the file is Apple's", () => {
		const expectedResult =
			"Q3 FY2014 to Q4 FY2026 · quarter ends · adjusted for splits";

		const result = shareholderReturnsCards(apple).shareCount.caption;

		expect(result).toBe(expectedResult);
	});

	it("should draw repurchases first and stock-based compensation second on card 4.3 when the file is Apple's", () => {
		const expectedResult = ["Repurchases", "Stock-based compensation"];

		const result = shareholderReturnsCards(
			apple,
		).repurchasesVsCompensation.data.series.map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should state the share of the year before when the latest year has no free cash flow", () => {
		const json = minimalCompanyFile();
		json.financials.annual.metrics.free_cash_flow = [5, null];

		const expectedResult = { ratio: 7 / 5, ratioPeriod: "FY2025" };

		const { ratio, ratioPeriod } = shareholderReturnsCards(
			parseCompanyFile(json),
		).cashReturned;
		const result = { ratio, ratioPeriod };

		expect(result).toEqual(expectedResult);
	});

	it("should state the share of free cash flow returned in the latest year when it has one", () => {
		const expectedResult = { ratio: 8 / 6, ratioPeriod: "FY2026" };

		const { ratio, ratioPeriod } = shareholderReturnsCards(
			parseCompanyFile(minimalCompanyFile()),
		).cashReturned;
		const result = { ratio, ratioPeriod };

		expect(result).toEqual(expectedResult);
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
