import { describe, expect, it } from "vitest";

import type { ShareCountCard } from "./shareholderReturnsCards";
import type { BridgeRow } from "./cashBridge";
import {
	bridgeRowColor,
	CHANGE_COLORS,
	describeChange,
	describeRow,
	rangeChange,
	signColor,
} from "./shareRange";

/** A card 4.1 with one share count per value, `null` for a missing count. */
function card(values: (number | null)[]): ShareCountCard {
	const periods = values.map((_, index) => ({
		label: `Q${index + 1} FY2026`,
		end: `2026-0${index + 1}-28`,
	}));
	const levels = {
		periods,
		series: [
			{
				key: "sharesOutstanding",
				name: "Common shares outstanding",
				points: values.map((value) => ({ value })),
				format: String,
			},
		],
	};
	return {
		number: "4.1",
		title: "Common Shares Outstanding",
		caption: "",
		label: "",
		levels,
		changes: levels,
		changeTitle: "",
		changeLabel: "",
	};
}

/** A bridge row from `from` to `to`. */
function row(from: number, to: number, total = false): BridgeRow {
	return {
		key: "row",
		label: "Q1 FY2026",
		tone: "shares",
		total,
		fromZero: total,
		value: to - from,
		from,
		to,
	};
}

describe("rangeChange", () => {
	it("should give the change in shares and as a fraction of the first count when both counts exist", () => {
		const expectedResult = {
			shares: -50,
			ratio: -0.25,
			from: "Q1 FY2026",
			to: "Q3 FY2026",
		};

		const result = rangeChange(card([200, 190, 150]), 0, 2);

		expect(result).toEqual(expectedResult);
	});

	it("should give no ratio when the first count is zero", () => {
		const result = rangeChange(card([0, 10]), 0, 1)?.ratio;

		expect(result).toBeNull();
	});

	it("should give null when a count is missing", () => {
		const result = rangeChange(card([200, null]), 0, 1);

		expect(result).toBeNull();
	});
});

describe("signColor", () => {
	it("should give the color of a fall when the shares fall", () => {
		const result = signColor(-1);

		expect(result).toBe(CHANGE_COLORS.below);
	});

	it("should give the color of a rise when the shares rise", () => {
		const result = signColor(1);

		expect(result).toBe(CHANGE_COLORS.above);
	});

	it("should give muted-foreground when the shares do not change", () => {
		const result = signColor(0);

		expect(result).toBe("var(--muted-foreground)");
	});
});

describe("bridgeRowColor", () => {
	it("should give chart-1 when the row is a count", () => {
		const result = bridgeRowColor(row(0, 100, true));

		expect(result).toBe("var(--chart-1)");
	});

	it("should give the color of a fall when the step falls", () => {
		const result = bridgeRowColor(row(100, 90));

		expect(result).toBe(CHANGE_COLORS.below);
	});
});

describe("describeRow", () => {
	it("should write the count alone when the row is a count", () => {
		const expectedResult = "14.5B";

		const result = describeRow(row(0, 14_530_000_000, true));

		expect(result).toBe(expectedResult);
	});

	it("should write the step and its percent of the count before when the row is a step", () => {
		const expectedResult = "−100.0M · −1.0%";

		const result = describeRow(row(10_000_000_000, 9_900_000_000));

		expect(result).toBe(expectedResult);
	});

	it("should write the step alone when the count before is zero", () => {
		const expectedResult = "+5.0M";

		const result = describeRow(row(0, 5_000_000));

		expect(result).toBe(expectedResult);
	});
});

describe("describeChange", () => {
	it("should leave out the percent when the change has no ratio", () => {
		const expectedResult = "+10.0M shares, Q1 FY2026 to Q2 FY2026";

		const result = describeChange({
			shares: 10_000_000,
			ratio: null,
			from: "Q1 FY2026",
			to: "Q2 FY2026",
		});

		expect(result).toBe(expectedResult);
	});
});
