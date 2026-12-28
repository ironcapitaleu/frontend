import { describe, expect, it } from "vitest";

import type { ShareCount } from "../../../lib/company/companyFile";
import type { IsoDate } from "../../../lib/company/types";
import { countChanges, QUARTERLY_COUNTS, YEARLY_COUNTS } from "./shareCounts";

/** Returns the shares outstanding at the balance sheet date `endsOn`. */
function sharesOn(endsOn: string, sharesOutstanding: number): ShareCount {
	return {
		period: { endsOn: endsOn as IsoDate, label: endsOn },
		sharesOutstanding,
		splitFactor: 1,
	};
}

describe("countChanges", () => {
	it("should give the change against the year before when the counts are yearly", () => {
		const counts = [sharesOn("2024-12-31", 1000), sharesOn("2025-12-31", 970)];

		const expectedResult = [null, { ratio: -0.03, shares: -30 }];

		const result = countChanges(counts, YEARLY_COUNTS);

		expect(result).toEqual(expectedResult);
	});

	it("should give null when two yearly counts lie half a year apart", () => {
		const counts = [sharesOn("2025-09-27", 1000), sharesOn("2026-03-28", 970)];

		const expectedResult = [null, null];

		const result = countChanges(counts, YEARLY_COUNTS);

		expect(result).toEqual(expectedResult);
	});

	it("should give null when a year is missing between two yearly counts", () => {
		const counts = [sharesOn("2023-12-31", 1000), sharesOn("2025-12-31", 970)];

		const expectedResult = [null, null];

		const result = countChanges(counts, YEARLY_COUNTS);

		expect(result).toEqual(expectedResult);
	});

	it("should give the change against the quarter before when two dates lie one quarter apart", () => {
		const counts = [sharesOn("2025-06-28", 1000), sharesOn("2025-09-27", 970)];

		const expectedResult = [null, { ratio: -0.03, shares: -30 }];

		const result = countChanges(counts, QUARTERLY_COUNTS);

		expect(result).toEqual(expectedResult);
	});

	it("should give null when the date before lies more than 120 days back", () => {
		const counts = [sharesOn("2025-03-29", 1000), sharesOn("2025-09-27", 970)];

		const expectedResult = [null, null];

		const result = countChanges(counts, QUARTERLY_COUNTS);

		expect(result).toEqual(expectedResult);
	});

	it("should give the change when the date before lies exactly 120 days back", () => {
		const counts = [sharesOn("2025-05-30", 1000), sharesOn("2025-09-27", 970)];

		const expectedResult = { ratio: -0.03, shares: -30 };

		const [, result] = countChanges(counts, QUARTERLY_COUNTS);

		expect(result).toEqual(expectedResult);
	});

	it("should give null when the date before lies 121 days back", () => {
		const counts = [sharesOn("2025-05-29", 1000), sharesOn("2025-09-27", 970)];

		const expectedResult = null;

		const [, result] = countChanges(counts, QUARTERLY_COUNTS);

		expect(result).toBe(expectedResult);
	});

	it("should give null when the count before is zero", () => {
		const counts = [sharesOn("2025-06-28", 0), sharesOn("2025-09-27", 970)];

		const expectedResult = [null, null];

		const result = countChanges(counts, QUARTERLY_COUNTS);

		expect(result).toEqual(expectedResult);
	});
});
