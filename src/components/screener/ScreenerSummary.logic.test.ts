import { describe, expect, it } from "vitest";

import {
	GOLD_SCREENER_ROWS,
	makeScreenerRow,
} from "@/test/fixtures/screener/screener-rows";

import { buildSummaryCells } from "./ScreenerSummary.logic";

describe("buildSummaryCells", () => {
	it("should print dashes and a neutral tone when the result set is empty", () => {
		const matched = [] as const;

		const expectedResult = [
			{ value: "—", tone: "neutral" },
			{ value: "—", tone: "neutral" },
			{ value: "—", tone: "neutral" },
			{ value: "—", tone: "neutral" },
			{ value: "—", tone: "neutral" },
		];

		const result = buildSummaryCells(matched, GOLD_SCREENER_ROWS).map(
			({ value, tone }) => ({ value, tone }),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should read each median from its own column when the whole universe matches", () => {
		const rows = GOLD_SCREENER_ROWS;

		const expectedResult = [
			{
				label: "Median growth",
				value: "+20.1%",
				universe: "+20.1%",
				tone: "positive",
			},
			{
				label: "Median operating margin",
				value: "33.2%",
				universe: "33.2%",
				tone: "neutral",
			},
			{
				label: "Median FCF margin",
				value: "14.6%",
				universe: "14.6%",
				tone: "neutral",
			},
			{
				label: "Median net debt",
				value: "40.1B",
				universe: "40.1B",
				tone: "neutral",
			},
			{
				label: "Median common shares, 1Y change",
				value: "+0.5%",
				universe: "+0.5%",
				tone: "neutral",
			},
		];

		const result = buildSummaryCells(rows, rows);

		expect(result).toEqual(expectedResult);
	});

	it("should skip a missing value when a row of the result set has none", () => {
		const matched = [
			makeScreenerRow({ cik: "1", netDebt: 10_000_000_000 }),
			makeScreenerRow({ cik: "2", netDebt: null }),
			makeScreenerRow({ cik: "3", netDebt: 30_000_000_000 }),
		];

		const expectedResult = "20.0B";

		const result = buildSummaryCells(matched, matched)[3].value;

		expect(result).toBe(expectedResult);
	});

	it("should tone the growth median as a loss when the median growth is negative", () => {
		const matched = [
			makeScreenerRow({ cik: "1", revenueGrowthTtm: -0.1 }),
			makeScreenerRow({ cik: "2", revenueGrowthTtm: -0.05 }),
			makeScreenerRow({ cik: "3", revenueGrowthTtm: 0.2 }),
		];

		const expectedResult = "negative";

		const result = buildSummaryCells(matched, GOLD_SCREENER_ROWS)[0].tone;

		expect(result).toBe(expectedResult);
	});

	it("should keep the shares median neutral when the median change is a loss", () => {
		const matched = [makeScreenerRow({ sharesChange1y: -0.03 })];

		const expectedResult = { value: "−3.0%", tone: "neutral" };

		const { value, tone } = buildSummaryCells(matched, GOLD_SCREENER_ROWS)[4];
		const result = { value, tone };

		expect(result).toEqual(expectedResult);
	});
});
