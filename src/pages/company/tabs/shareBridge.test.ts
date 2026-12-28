import { describe, expect, it } from "vitest";

import type { ShareCount } from "../../../lib/company/companyFile";
import type { IsoDate } from "../../../lib/company/types";
import { bridgeRows } from "./cashBridge";
import {
	latestYearStart,
	shareBridge,
	shareBridgeAxis,
	stepRatio,
} from "./shareBridge";
import { QUARTERLY_COUNTS, YEARLY_COUNTS } from "./shareCounts";

/** Returns one count per quarter of `labels`, with the counts of `values`. */
function counts(labels: string[], values: number[]): ShareCount[] {
	return labels.map((label, index) => ({
		period: {
			label,
			endsOn: `2020-01-${String(index + 1).padStart(2, "0")}` as IsoDate,
		},
		sharesOutstanding: values[index],
		splitFactor: 1,
	}));
}

/** The labels of 13 quarters, from Q4 FY2020 to Q4 FY2023. */
const QUARTERS = [
	"Q4 FY2020",
	...["FY2021", "FY2022", "FY2023"].flatMap((year) =>
		["Q1", "Q2", "Q3", "Q4"].map((quarter) => `${quarter} ${year}`),
	),
];

/** The place of the first count after the gap of {@link sharesWithGap}. */
const GAP_AT = 6;

/** The counts of {@link QUARTERS}, one day apart, with a gap of a year before Q2 FY2022. */
function sharesWithGap(): ShareCount[] {
	return counts(
		QUARTERS,
		QUARTERS.map((_, index) => 1000 - index),
	).map((count, index) =>
		index < GAP_AT
			? count
			: {
					...count,
					period: {
						...count.period,
						// A year after the count before, so one step spans the gap.
						endsOn: `2021-01-${String(index).padStart(2, "0")}` as IsoDate,
					},
				},
	);
}

describe("shareBridge", () => {
	it("should give a count, one step per quarter, and a count when the range holds three steps", () => {
		const shares = counts(["Q1", "Q2", "Q3", "Q4"], [100, 98, 99, 95]);

		const expectedResult = [
			["Q1", 100],
			["Q2", -2],
			["Q3", 1],
			["Q4", -4],
			["Q4", 95],
		];

		const bridge = shareBridge(shares, 0, 3, QUARTERLY_COUNTS);
		const result = bridgeRows(bridge ?? never()).map(({ label, value }) => [
			label,
			value,
		]);

		expect(result).toEqual(expectedResult);
	});

	it("should give one step per fiscal year and name a part year by its quarters when the range is longer than eight quarters", () => {
		const shares = counts(
			QUARTERS.slice(2),
			QUARTERS.slice(2).map((_, index) => 1000 - index),
		);

		const expectedResult = [
			"Q2 FY2021",
			"FY2021 (2 q)",
			"FY2022",
			"FY2023",
			"Q4 FY2023",
		];

		const bridge = shareBridge(shares, 0, shares.length - 1, QUARTERLY_COUNTS);
		const result = bridgeRows(bridge ?? never()).map(({ label }) => label);

		expect(result).toEqual(expectedResult);
	});

	it("should sum the quarters of a fiscal year in its step when the range is longer than eight quarters", () => {
		const shares = counts(
			QUARTERS,
			QUARTERS.map((_, index) => 1000 - index * index),
		);

		const expectedResult = 1000 - 4 * 4 - (1000 - 0);

		const bridge = shareBridge(shares, 0, shares.length - 1, QUARTERLY_COUNTS);
		const result = bridgeRows(bridge ?? never()).find(
			({ label }) => label === "FY2021",
		)?.value;

		expect(result).toBe(expectedResult);
	});

	it("should name both ends of a step when the counts lie more than one quarter apart", () => {
		const shares: ShareCount[] = [
			["Q1 FY2021", "2020-12-26", 100],
			["Q3 FY2021", "2021-06-26", 96],
		].map(([label, endsOn, value]) => ({
			period: { label: String(label), endsOn: endsOn as IsoDate },
			sharesOutstanding: Number(value),
			splitFactor: 1,
		}));

		const expectedResult = "Q1 FY2021 → Q3 FY2021";

		const bridge = shareBridge(shares, 0, 1, QUARTERLY_COUNTS);
		const result = bridgeRows(bridge ?? never())[1].label;

		expect(result).toBe(expectedResult);
	});

	it("should keep a step across a gap in its own row when the bridge steps per year", () => {
		const shares = sharesWithGap();

		const expectedResult = [
			"Q4 FY2020",
			"FY2021",
			"FY2022 (1 q)",
			"Q1 FY2022 → Q2 FY2022",
			"FY2022 (2 q)",
			"FY2023",
			"Q4 FY2023",
		];

		const bridge = shareBridge(shares, 0, shares.length - 1, QUARTERLY_COUNTS);
		const result = bridgeRows(bridge ?? never()).map(({ label }) => label);

		expect(result).toEqual(expectedResult);
	});

	it("should give each row its own key when a gap splits a fiscal year", () => {
		const shares = sharesWithGap();

		const bridge = shareBridge(shares, 0, shares.length - 1, QUARTERLY_COUNTS);
		const keys = bridgeRows(bridge ?? never()).map(({ key }) => key);
		const expectedResult = [...new Set(keys)];

		const result = keys;

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["two years", 2, ["FY2020", "FY2021", "FY2022", "FY2022"]],
		["three years", 3, ["FY2020", "FY2021", "FY2022", "FY2023", "FY2023"]],
	])(
		"should give one step per year when yearly counts span %s",
		(_, last, expectedResult) => {
			const shares = ["FY2020", "FY2021", "FY2022", "FY2023"].map(
				(label, index): ShareCount => ({
					period: { label, endsOn: `${2020 + index}-12-31` as IsoDate },
					sharesOutstanding: 1000 - index,
					splitFactor: 1,
				}),
			);

			const bridge = shareBridge(shares, 0, last, YEARLY_COUNTS);
			const result = bridgeRows(bridge ?? never()).map(({ label }) => label);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should count the quarters of a step by its days when a yearly count comes after half a year", () => {
		const shares = [
			["FY2022", "2022-12-31"],
			["FY2023", "2023-12-31"],
			["FY2024", "2024-12-31"],
			["Q2 FY2025", "2025-06-30"],
		].map(
			([label, endsOn], index): ShareCount => ({
				period: { label, endsOn: endsOn as IsoDate },
				sharesOutstanding: 1000 - index,
				splitFactor: 1,
			}),
		);

		const expectedResult = [
			"FY2022",
			"FY2023",
			"FY2024",
			"FY2025 (2 q)",
			"Q2 FY2025",
		];

		const bridge = shareBridge(shares, 0, 3, YEARLY_COUNTS);
		const result = bridgeRows(bridge ?? never()).map(({ label }) => label);

		expect(result).toEqual(expectedResult);
	});

	it("should count one quarter when a yearly count comes one month after a year end", () => {
		const shares = [
			["FY2021", "2021-12-31"],
			["FY2022", "2022-12-31"],
			["FY2023", "2023-12-31"],
			["FY2024", "2024-12-31"],
			["Q1 FY2025", "2025-01-31"],
		].map(
			([label, endsOn], index): ShareCount => ({
				period: { label, endsOn: endsOn as IsoDate },
				sharesOutstanding: 1000 - index,
				splitFactor: 1,
			}),
		);

		const expectedResult = "FY2025 (1 q)";

		const bridge = shareBridge(shares, 0, 4, YEARLY_COUNTS);
		const result = bridgeRows(bridge ?? never())[4].label;

		expect(result).toBe(expectedResult);
	});

	it("should give null when the range starts where it ends", () => {
		const shares = counts(["Q1", "Q2"], [100, 98]);

		const result = shareBridge(shares, 1, 1, QUARTERLY_COUNTS);

		expect(result).toBeNull();
	});
});

describe("shareBridgeAxis", () => {
	it("should start the axis below the lowest count by most of the spread of the counts when the counts fall", () => {
		const bridge = shareBridge(
			counts(["Q1", "Q2"], [100, 90]),
			0,
			1,
			QUARTERLY_COUNTS,
		);

		const expectedResult = { low: 90 - 10 * 0.9, high: 100 + 10 * 0.08 };

		const result = shareBridgeAxis(bridge ?? never());

		expect(result).toEqual(expectedResult);
	});

	it("should keep an axis of some span when the count does not change", () => {
		const bridge = shareBridge(
			counts(["Q1", "Q2"], [100, 100]),
			0,
			1,
			QUARTERLY_COUNTS,
		);

		const axis = shareBridgeAxis(bridge ?? never());
		const result = axis.high > axis.low;

		expect(result).toBe(true);
	});
});

describe("stepRatio", () => {
	it("should give the step as a fraction of the count before when the row is a step", () => {
		const bridge = shareBridge(
			counts(["Q1", "Q2"], [200, 190]),
			0,
			1,
			QUARTERLY_COUNTS,
		);

		const expectedResult = -0.05;

		const result = stepRatio(bridgeRows(bridge ?? never())[1]);

		expect(result).toBe(expectedResult);
	});

	it("should give null when the row is a count", () => {
		const bridge = shareBridge(
			counts(["Q1", "Q2"], [200, 190]),
			0,
			1,
			QUARTERLY_COUNTS,
		);

		const result = stepRatio(bridgeRows(bridge ?? never())[0]);

		expect(result).toBeNull();
	});
});

function never(): never {
	throw new Error("The bridge is missing");
}

/** Returns one count of 100 shares per date of `ends`. */
function countsAt(ends: IsoDate[]): ShareCount[] {
	return ends.map((endsOn) => ({
		period: { label: endsOn, endsOn },
		sharesOutstanding: 100,
		splitFactor: 1,
	}));
}

describe("latestYearStart", () => {
	it("should go back four quarters when the fiscal year has 53 weeks", () => {
		const shares = countsAt([
			"2022-06-25",
			"2022-09-24",
			"2022-12-31",
			"2023-04-01",
			"2023-07-01",
			"2023-09-30",
		] as IsoDate[]);

		const expectedResult = 1;

		const result = latestYearStart(shares);

		expect(result).toBe(expectedResult);
	});

	it("should go back one year when the company counts its shares once per year", () => {
		const shares = countsAt([
			"2022-12-31",
			"2023-12-31",
			"2024-12-31",
			"2025-12-31",
		] as IsoDate[]);

		const expectedResult = 2;

		const result = latestYearStart(shares);

		expect(result).toBe(expectedResult);
	});

	it("should start at the count before the last when the counts lie years apart", () => {
		const shares = countsAt(["2021-12-31", "2025-12-31"] as IsoDate[]);

		const expectedResult = 0;

		const result = latestYearStart(shares);

		expect(result).toBe(expectedResult);
	});

	it("should start at 0 when the company counts no shares", () => {
		const expectedResult = 0;

		const result = latestYearStart([]);

		expect(result).toBe(expectedResult);
	});
});
