import { describe, expect, it } from "vitest";

import { minimalCompanyFile } from "../../test/fixtures/company/minimal-company-file";
import { oldFiguresNote } from "./oldFigures";
import { parseCompanyFile } from "./parseCompanyFile";
import type { PeriodView } from "./tabs";
import type { IsoDate } from "./types";

/** The note of a company whose only period of `view` ends on `endsOn`, with data of `asOf`. */
function noteOf(view: PeriodView, endsOn: string, asOf: string) {
	const { company, financials } = parseCompanyFile(minimalCompanyFile());
	const period = { endsOn: endsOn as IsoDate, label: "the period" };
	return oldFiguresNote(
		{
			company: { ...company, asOf: asOf as IsoDate },
			financials: {
				...financials,
				[view]: { ...financials[view], periods: [period] },
			},
		},
		view,
	);
}

describe("oldFiguresNote", () => {
	it("should name the latest year when the figures are old", () => {
		const endsOn = "2020-03-31";
		const asOf = "2026-12-28";

		const expectedResult =
			"Old figures. The latest fiscal year that we have is the period, which ended on 2020-03-31.";

		const result = noteOf("annual", endsOn, asOf);

		expect(result).toBe(expectedResult);
	});

	it("should name the latest quarter when the figures are old", () => {
		const endsOn = "2026-03-27";
		const asOf = "2026-12-28";

		const expectedResult =
			"Old figures. The latest quarter that we have is the period, which ended on 2026-03-27.";

		const result = noteOf("quarterly", endsOn, asOf);

		expect(result).toBe(expectedResult);
	});

	it.each<[string, PeriodView, string, string, boolean]>([
		["a year of 18 months", "annual", "2025-06-28", "2026-12-28", false],
		[
			"a year of 18 months and a day",
			"annual",
			"2025-06-27",
			"2026-12-28",
			true,
		],
		["a quarter of 9 months", "quarterly", "2026-03-28", "2026-12-28", false],
		[
			"a year at the end of a short month",
			"annual",
			"2025-08-31",
			"2027-02-28",
			false,
		],
		[
			"a year one day past a short month",
			"annual",
			"2025-08-31",
			"2027-03-01",
			true,
		],
	])(
		"should tell whether the figures are old when the latest period is %s",
		(_, view, endsOn, asOf, expectedResult) => {
			const result = noteOf(view, endsOn, asOf) !== null;

			expect(result).toBe(expectedResult);
		},
	);

	it("should return null when the company has no period", () => {
		const { company, financials } = parseCompanyFile(minimalCompanyFile());
		const empty = { ...financials.annual, periods: [] };

		const expectedResult = null;

		const result = oldFiguresNote(
			{ company, financials: { ...financials, annual: empty } },
			"annual",
		);

		expect(result).toBe(expectedResult);
	});
});
