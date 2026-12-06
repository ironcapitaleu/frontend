import { describe, expect, it } from "vitest";

import type { ShareCount } from "../../../lib/company/companyFile";
import type { IsoDate } from "../../../lib/company/types";
import { shareChanges, sharesAtYearEnds } from "./yearEndShares";

/** Returns the shares outstanding at the balance sheet date `endsOn`. */
function sharesOn(endsOn: string, sharesOutstanding: number): ShareCount {
	return {
		period: { endsOn: endsOn as IsoDate, label: endsOn },
		sharesOutstanding,
		splitFactor: 1,
	};
}

function dates(...values: string[]): IsoDate[] {
	return values as IsoDate[];
}

describe("sharesAtYearEnds", () => {
	it("should take the shares of a balance sheet date when it lies within 45 days of the year end", () => {
		const shares = [sharesOn("2025-11-10", 900)];

		const expectedResult = [900];

		const result = sharesAtYearEnds(dates("2025-09-27"), shares);

		expect(result).toEqual(expectedResult);
	});

	it("should give null when no balance sheet date lies within 45 days of the year end", () => {
		const shares = [sharesOn("2025-06-28", 900), sharesOn("2025-12-27", 880)];

		const expectedResult = [null];

		const result = sharesAtYearEnds(dates("2025-09-27"), shares);

		expect(result).toEqual(expectedResult);
	});

	it("should take the shares when the balance sheet date lies exactly 45 days after the year end", () => {
		const shares = [sharesOn("2025-03-02", 700)];

		const expectedResult = [700];

		const result = sharesAtYearEnds(dates("2025-01-16"), shares);

		expect(result).toEqual(expectedResult);
	});

	it("should give null when the balance sheet date lies 46 days before the year end", () => {
		const shares = [sharesOn("2024-12-01", 700)];

		const expectedResult = [null];

		const result = sharesAtYearEnds(dates("2025-01-16"), shares);

		expect(result).toEqual(expectedResult);
	});

	it("should take the nearest balance sheet date when two lie within 45 days of the year end", () => {
		const shares = [sharesOn("2025-09-01", 910), sharesOn("2025-09-30", 905)];

		const expectedResult = [905];

		const result = sharesAtYearEnds(dates("2025-09-27"), shares);

		expect(result).toEqual(expectedResult);
	});

	it("should take the date first in the list when two dates lie equally far from the year end", () => {
		const shares = [sharesOn("2025-09-17", 910), sharesOn("2025-10-07", 905)];

		const expectedResult = [910];

		const result = sharesAtYearEnds(dates("2025-09-27"), shares);

		expect(result).toEqual(expectedResult);
	});
});

describe("shareChanges", () => {
	it("should give the change against the year before when both year ends have shares", () => {
		const shares = [sharesOn("2024-09-28", 1000), sharesOn("2025-09-27", 1250)];

		const expectedResult = [null, 0.25];

		const result = shareChanges(dates("2024-09-28", "2025-09-27"), shares);

		expect(result).toEqual(expectedResult);
	});

	it("should give null for a year and the year after when the year has no matched shares", () => {
		const shares = [sharesOn("2023-09-30", 1000), sharesOn("2025-09-27", 800)];

		const expectedResult = [null, null, null];

		const result = shareChanges(
			dates("2023-09-30", "2024-09-28", "2025-09-27"),
			shares,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give null when the year end holds zero shares", () => {
		const shares = [sharesOn("2024-09-28", 1000), sharesOn("2025-09-27", 0)];

		const expectedResult = [null, null];

		const result = shareChanges(dates("2024-09-28", "2025-09-27"), shares);

		expect(result).toEqual(expectedResult);
	});

	it("should give null when the year before holds zero shares", () => {
		const shares = [sharesOn("2024-09-28", 0), sharesOn("2025-09-27", 800)];

		const expectedResult = [null, null];

		const result = shareChanges(dates("2024-09-28", "2025-09-27"), shares);

		expect(result).toEqual(expectedResult);
	});
});
