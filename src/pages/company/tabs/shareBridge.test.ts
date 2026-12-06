import { describe, expect, it } from "vitest";

import type { ShareCount } from "../../../lib/company/companyFile";
import type { IsoDate } from "../../../lib/company/types";
import { bridgeRows } from "./cashBridge";
import { shareBridge, shareBridgeAxis, stepRatio } from "./shareBridge";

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

		const bridge = shareBridge(shares, 0, 3);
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

		const bridge = shareBridge(shares, 0, shares.length - 1);
		const result = bridgeRows(bridge ?? never()).map(({ label }) => label);

		expect(result).toEqual(expectedResult);
	});

	it("should sum the quarters of a fiscal year in its step when the range is longer than eight quarters", () => {
		const shares = counts(
			QUARTERS,
			QUARTERS.map((_, index) => 1000 - index * index),
		);

		const expectedResult = 1000 - 4 * 4 - (1000 - 0);

		const bridge = shareBridge(shares, 0, shares.length - 1);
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

		const bridge = shareBridge(shares, 0, 1);
		const result = bridgeRows(bridge ?? never())[1].label;

		expect(result).toBe(expectedResult);
	});

	it("should keep a step across a gap in its own row when the bridge steps per year", () => {
		const gapAt = 6;
		const shares = counts(
			QUARTERS,
			QUARTERS.map((_, index) => 1000 - index),
		).map((count, index) =>
			index < gapAt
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

		const expectedResult = [
			"Q4 FY2020",
			"FY2021",
			"FY2022 (1 q)",
			"Q1 FY2022 → Q2 FY2022",
			"FY2022 (2 q)",
			"FY2023",
			"Q4 FY2023",
		];

		const bridge = shareBridge(shares, 0, shares.length - 1);
		const result = bridgeRows(bridge ?? never()).map(({ label }) => label);

		expect(result).toEqual(expectedResult);
	});

	it("should give each row its own key when a gap splits a fiscal year", () => {
		const shares = counts(
			QUARTERS,
			QUARTERS.map((_, index) => 1000 - index),
		).map((count, index) =>
			index < 6
				? count
				: {
						...count,
						period: {
							...count.period,
							endsOn: `2021-01-${String(index).padStart(2, "0")}` as IsoDate,
						},
					},
		);

		const bridge = shareBridge(shares, 0, shares.length - 1);
		const keys = bridgeRows(bridge ?? never()).map(({ key }) => key);
		const result = new Set(keys).size === keys.length;

		expect(result).toBe(true);
	});

	it("should give null when the range starts where it ends", () => {
		const shares = counts(["Q1", "Q2"], [100, 98]);

		const result = shareBridge(shares, 1, 1);

		expect(result).toBeNull();
	});
});

describe("shareBridgeAxis", () => {
	it("should start the axis below the lowest count by most of the spread of the counts when the counts fall", () => {
		const bridge = shareBridge(counts(["Q1", "Q2"], [100, 90]), 0, 1);

		const expectedResult = { low: 90 - 10 * 0.9, high: 100 + 10 * 0.08 };

		const result = shareBridgeAxis(bridge ?? never());

		expect(result).toEqual(expectedResult);
	});

	it("should keep an axis of some span when the count does not change", () => {
		const bridge = shareBridge(counts(["Q1", "Q2"], [100, 100]), 0, 1);

		const axis = shareBridgeAxis(bridge ?? never());
		const result = axis.high > axis.low;

		expect(result).toBe(true);
	});
});

describe("stepRatio", () => {
	it("should give the step as a fraction of the count before when the row is a step", () => {
		const bridge = shareBridge(counts(["Q1", "Q2"], [200, 190]), 0, 1);

		const expectedResult = -0.05;

		const result = stepRatio(bridgeRows(bridge ?? never())[1]);

		expect(result).toBe(expectedResult);
	});

	it("should give null when the row is a count", () => {
		const bridge = shareBridge(counts(["Q1", "Q2"], [200, 190]), 0, 1);

		const result = stepRatio(bridgeRows(bridge ?? never())[0]);

		expect(result).toBeNull();
	});
});

function never(): never {
	throw new Error("The bridge is missing");
}
