import { describe, expect, it } from "vitest";

import {
	daysBetween,
	fiscalQuarterLabel,
	fiscalYearLabel,
	labelYearEndMonth,
	lastMonth,
	monthSpan,
} from "./periodLabels";
import type { IsoDate } from "./types";

const date = (text: string) => text as IsoDate;

describe("fiscalYearLabel", () => {
	it("should take the year of the period end when the year ends in September", () => {
		const expectedResult = "FY2026";

		const result = fiscalYearLabel(date("2026-09-26"));

		expect(result).toBe(expectedResult);
	});

	it("should take the year of the period end when the year ends in January", () => {
		const expectedResult = "FY2026";

		const result = fiscalYearLabel(date("2026-01-25"));

		expect(result).toBe(expectedResult);
	});

	it("should keep the earlier year when a 52/53-week year ends a few days into January", () => {
		const expectedResult = "FY2022";

		const result = fiscalYearLabel(date("2023-01-01"));

		expect(result).toBe(expectedResult);
	});
});

describe("fiscalQuarterLabel", () => {
	it("should name the first quarter of the next fiscal year when a September year has just ended", () => {
		const expectedResult = "Q1 FY2027";

		const result = fiscalQuarterLabel(date("2026-12-26"), 9);

		expect(result).toBe(expectedResult);
	});

	it("should name the fourth quarter when the quarter ends with the fiscal year", () => {
		const expectedResult = "Q4 FY2026";

		const result = fiscalQuarterLabel(date("2026-09-26"), 9);

		expect(result).toBe(expectedResult);
	});

	it("should name the fourth quarter of the ending year when the year ends in January", () => {
		const expectedResult = "Q4 FY2026";

		const result = fiscalQuarterLabel(date("2026-01-25"), 1);

		expect(result).toBe(expectedResult);
	});

	it("should name the first quarter of the next year when a January year end has passed", () => {
		const expectedResult = "Q1 FY2027";

		const result = fiscalQuarterLabel(date("2026-04-26"), 1);

		expect(result).toBe(expectedResult);
	});

	it("should keep the month of the quarter when the quarter ends a few days into the next month", () => {
		const expectedResult = "Q4 FY2026";

		const result = fiscalQuarterLabel(date("2026-10-03"), 9);

		expect(result).toBe(expectedResult);
	});

	it("should follow the calendar quarters when the year ends in December", () => {
		const expectedResult = "Q1 FY2026";

		const result = fiscalQuarterLabel(date("2026-03-31"), 12);

		expect(result).toBe(expectedResult);
	});

	it("should name the quarter of the same fiscal year as the annual label when a year ends on 2026-01-03", () => {
		const endsOn = date("2026-01-03");

		const expectedResult = "Q4 FY2025";

		const result = fiscalQuarterLabel(endsOn, labelYearEndMonth(endsOn));

		expect(result).toBe(expectedResult);
	});
});

describe("labelYearEndMonth", () => {
	it("should name December when a 52/53-week year ends in the first days of January", () => {
		const expectedResult = 12;

		const result = labelYearEndMonth(date("2026-01-03"));

		expect(result).toBe(expectedResult);
	});
});

describe("lastMonth", () => {
	it("should name the month before when a 52/53-week year ends in the first days of a month", () => {
		const expectedResult = "Dec 2025";

		const result = lastMonth(date("2026-01-03"));

		expect(result).toBe(expectedResult);
	});
});

describe("monthSpan", () => {
	it("should name the first and the last month with their years when a fiscal year spans two calendar years", () => {
		const expectedResult = "Oct 2024 – Sep 2025";

		const result = monthSpan(date("2025-09-27"), 12);

		expect(result).toBe(expectedResult);
	});

	it("should name the year once when a quarter falls in one calendar year", () => {
		const expectedResult = "Oct – Dec 2024";

		const result = monthSpan(date("2024-12-28"), 3);

		expect(result).toBe(expectedResult);
	});

	it("should keep the month before when a 52/53-week year ends in the first days of a month", () => {
		const expectedResult = "Jan – Dec 2025";

		const result = monthSpan(date("2026-01-03"), 12);

		expect(result).toBe(expectedResult);
	});
});

describe("daysBetween", () => {
	it("should count the days when the second date is later", () => {
		const expectedResult = 7;

		const result = daysBetween(
			"2026-01-03" as IsoDate,
			"2026-01-10" as IsoDate,
		);

		expect(result).toBe(expectedResult);
	});

	it("should return a negative count across a year end when the second date is earlier", () => {
		const expectedResult = -3;

		const result = daysBetween(
			"2026-01-03" as IsoDate,
			"2025-12-31" as IsoDate,
		);

		expect(result).toBe(expectedResult);
	});
});
