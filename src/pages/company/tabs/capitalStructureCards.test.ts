import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import {
	bucketLabel,
	formatMultiple,
	costOfDebtCard,
	interestCoverageCard,
	ladderLead,
	maturityLadderCard,
	noLadderLine,
	pinnedYear,
	rateOnDebt,
	switchYears,
	yearCaption,
} from "./capitalStructureCards";

/** The minimal company file with `lines` in its annual block, two fiscal years. */
function fileWithLines(lines: Record<string, (number | null)[]>) {
	const file = minimalCompanyFile();
	return parseCompanyFile({
		...file,
		financials: {
			...file.financials,
			annual: { ...file.financials.annual, lines },
		},
	});
}

/** The minimal company file with no fiscal year in its annual block. */
function fileWithNoFiscalYear() {
	const file = minimalCompanyFile();
	return parseCompanyFile({
		...file,
		financials: {
			...file.financials,
			annual: {
				...file.financials.annual,
				period_ends: [],
				lines: {},
				metrics: Object.fromEntries(
					Object.keys(file.financials.annual.metrics).map((key) => [key, []]),
				),
			},
		},
	});
}

/** The minimal company file with `years` fiscal years, ending in 2019, 2020 and on, and no line. */
function fileWithYears(years: number) {
	const file = minimalCompanyFile();
	const { annual } = file.financials;
	return parseCompanyFile({
		...file,
		financials: {
			...file.financials,
			annual: {
				...annual,
				period_ends: Array.from(
					{ length: years },
					(_, year) => `${2019 + year}-06-30`,
				),
				lines: {},
				metrics: Object.fromEntries(
					Object.keys(annual.metrics).map((key) => [
						key,
						Array.from({ length: years }, () => null),
					]),
				),
			},
		},
	});
}

/** A ladder whose latest fiscal year has every bucket but year four. */
const LADDER = {
	DebtDueInYearOne: [1, 10],
	DebtDueInYearTwo: [2, 20],
	DebtDueInYearThree: [3, 30],
	DebtDueInYearFour: [4, null],
	DebtDueInYearFive: [5, 50],
	DebtDueAfterYearFive: [6, 60],
};

describe("maturityLadderCard", () => {
	it("should return the buckets of the latest fiscal year nearest first when the file has a ladder", () => {
		const file = fileWithLines(LADDER);

		const expectedResult = [10, 20, 30, null, 50, 60];

		const result = maturityLadderCard(file)?.data.series[0].points.map(
			({ value }) => value,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should date each bucket after the one before when the file has a ladder", () => {
		const file = fileWithLines(LADDER);

		const expectedResult = [
			"2027-01-25",
			"2028-01-25",
			"2029-01-25",
			"2030-01-25",
			"2031-01-25",
			"9999-12-31",
		];

		const result = maturityLadderCard(file)?.data.periods.map(({ end }) => end);

		expect(result).toEqual(expectedResult);
	});

	it("should name the open bucket from the end of year five when the file has a ladder", () => {
		const file = fileWithLines(LADDER);

		const expectedResult = "After Jan 2031";

		const result = maturityLadderCard(file)?.data.periods[5].detail;

		expect(result).toBe(expectedResult);
	});

	it("should name the fiscal year end and the currency in the caption when the file has a ladder", () => {
		const file = fileWithLines(LADDER);

		const expectedResult = "FY2026 · 2026-01-25 · USD";

		const result = maturityLadderCard(file)?.caption;

		expect(result).toBe(expectedResult);
	});

	it("should return null when the latest fiscal year has no bucket", () => {
		const file = fileWithLines({
			DebtDueInYearOne: [1, null],
			DebtDueAfterYearFive: [6, null],
		});

		const expectedResult = null;

		const result = maturityLadderCard(file);

		expect(result).toBe(expectedResult);
	});

	it("should return null when the file has no fiscal year", () => {
		const file = fileWithNoFiscalYear();

		const expectedResult = null;

		const result = maturityLadderCard(file);

		expect(result).toBe(expectedResult);
	});

	it("should write the amounts in the currency of the file when the file has a ladder", () => {
		const file = fileWithLines({ DebtDueInYearOne: [null, 9_943_000_000] });

		const expectedResult = "$9.9B";

		const result =
			maturityLadderCard(file)?.data.series[0].format(9_943_000_000);

		expect(result).toBe(expectedResult);
	});
});

describe("maturityLadderCard labels", () => {
	it("should label each bucket with its fiscal year when the fiscal year label holds a year", () => {
		const file = fileWithLines(LADDER);

		const expectedResult = [
			"FY2027",
			"FY2028",
			"FY2029",
			"FY2030",
			"FY2031",
			"Later",
		];

		const result = maturityLadderCard(file)?.data.periods.map(
			({ label }) => label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the bucket label Y1 when the fiscal year label holds no year", () => {
		const bucket = { concept: "DebtDueInYearOne", label: "Y1", years: 1 };

		const expectedResult = "Y1";

		const result = bucketLabel(bucket, "2026");

		expect(result).toBe(expectedResult);
	});
});

describe("ladderLead", () => {
	it("should add up the debt due within one, three and five years when the file has a ladder", () => {
		const file = fileWithLines(LADDER);

		const expectedResult = ["$10.0", "$60.0", "$110.0"];

		const result = ladderLead(file)
			?.figures.slice(0, 3)
			.map(({ value }) => value);

		expect(result).toEqual(expectedResult);
	});

	it("should count an untagged bucket as none when a bucket of the latest fiscal year is missing", () => {
		const file = fileWithLines({ ...LADDER, DebtDueInYearOne: [1, null] });

		const expectedResult = "$0.0";

		const result = ladderLead(file)?.figures[0].value;

		expect(result).toBe(expectedResult);
	});

	it("should give each sum its share of all the debt in the ladder when the file has a ladder", () => {
		const file = fileWithLines(LADDER);

		const expectedResult = "35.3% of the debt";

		const result = ladderLead(file)?.figures[1].note;

		expect(result).toBe(expectedResult);
	});

	it("should add the cash and the short-term investments when the file has both", () => {
		const file = fileWithLines({
			...LADDER,
			CashAndEquivalents: [0, 40],
			ShortTermInvestments: [0, 25],
		});

		const expectedResult = 65;

		const result = ladderLead(file)?.cash;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["the file has both cash lines", { ShortTermInvestments: [0, 25] }, true],
		["the file has one cash line", {}, false],
	])(
		"should say whether the cash adds two amounts when %s",
		(_, investments, addsCash) => {
			const file = fileWithLines({
				...LADDER,
				CashAndEquivalents: [0, 40],
				...investments,
			});

			const expectedResult = addsCash;

			const result = ladderLead(file)?.addsCash;

			expect(result).toBe(expectedResult);
		},
	);

	it("should name the amount and the date in the label of the cash line when the file has cash", () => {
		const file = fileWithLines({ ...LADDER, CashAndEquivalents: [0, 40] });

		const expectedResult = "Cash $40.0 at 2026-01-25";

		const result = ladderLead(file)?.cashLabel;

		expect(result).toBe(expectedResult);
	});

	it("should return no cash when the file holds neither cash line", () => {
		const file = fileWithLines(LADDER);

		const expectedResult = null;

		const result = ladderLead(file)?.cash;

		expect(result).toBe(expectedResult);
	});

	it("should return null when the latest fiscal year has no bucket", () => {
		const file = fileWithLines({ DebtDueInYearOne: [1, null] });

		const expectedResult = null;

		const result = ladderLead(file);

		expect(result).toBe(expectedResult);
	});
});

describe("noLadderLine", () => {
	it("should name the latest fiscal year when the file has fiscal years", () => {
		const file = fileWithLines({});

		const expectedResult = "No debt maturities · FY2026";

		const result = noLadderLine(file);

		expect(result).toBe(expectedResult);
	});
	it("should say that the file holds no fiscal year when the file has no fiscal year", () => {
		const file = fileWithNoFiscalYear();

		const expectedResult = "No fiscal year";

		const result = noLadderLine(file);

		expect(result).toBe(expectedResult);
	});
});

describe("costOfDebtCard", () => {
	it("should divide the interest expense by the average debt when the year before has the debt", () => {
		const file = fileWithLines({
			InterestExpense: [2, 3],
			LongTermDebtIncludingCurrentMaturities: [50, 70],
		});

		const expectedResult = [null, 0.05];

		const result = costOfDebtCard(file).data.series[0].points.map(
			({ value }) => value,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should add the interest expense and the debt to the Data table when the card draws", () => {
		const file = fileWithLines({});

		const expectedResult = ["Interest expense", "Total long-term debt"];

		const result = costOfDebtCard(file).tableSeries?.map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should write the tick as a percent when the card draws", () => {
		const card = costOfDebtCard(fileWithLines({}));

		const expectedResult = "4%";

		const result = card.formatTick?.(0.04);

		expect(result).toBe(expectedResult);
	});
});

describe("costOfDebtCard after a move of the year end", () => {
	it("should give no rate when the year before ended more than a year earlier", () => {
		const file = minimalCompanyFile();
		const moved = parseCompanyFile({
			...file,
			financials: {
				...file.financials,
				annual: {
					...file.financials.annual,
					period_ends: ["2024-12-31", "2026-06-30"],
					lines: {
						InterestExpense: [2, 3],
						LongTermDebtIncludingCurrentMaturities: [50, 70],
					},
				},
			},
		});

		const expectedResult = null;

		const result = costOfDebtCard(moved).data.series[0].points[1].value;

		expect(result).toBe(expectedResult);
	});
});

describe("rateOnDebt", () => {
	it.each([
		["the interest expense is missing", null, 50, 70],
		["the debt at the start is missing", 3, null, 70],
		["the debt at the end is missing", 3, 50, null],
		["the average debt is zero", 3, 0, 0],
		["the average debt is below zero", 3, -10, 0],
		["the interest expense is zero", 0, 50, 70],
		["the interest expense is below zero", -1, 50, 70],
	])("should return null when %s", (_case, interest, start, end) => {
		const expectedResult = null;

		const result = rateOnDebt(interest, start, end);

		expect(result).toBe(expectedResult);
	});
});

describe("interestCoverageCard", () => {
	// The minimal file holds a free cash flow of 5 and 6 in its two fiscal years.
	it("should divide the operating income by the interest expense when both values are reported", () => {
		const file = fileWithLines({
			InterestExpense: [2, 3],
			OperatingIncome: [10, 12],
		});

		const expectedResult = [5, 4];

		const result = interestCoverageCard(file).data.series[0].points.map(
			({ value }) => value,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should divide the free cash flow by the interest expense when both values are reported", () => {
		const file = fileWithLines({ InterestExpense: [2, 3] });

		const expectedResult = [2.5, 2];

		const result = interestCoverageCard(file).data.series[1].points.map(
			({ value }) => value,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should return null when the interest expense is missing or not above zero", () => {
		const file = fileWithLines({ InterestExpense: [null, 0] });

		const expectedResult = [null, null];

		const result = interestCoverageCard(file).data.series[1].points.map(
			({ value }) => value,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should add the three amounts to the Data table when the card draws", () => {
		const file = fileWithLines({ InterestExpense: [2, 3] });

		const expectedResult = [
			"Operating income",
			"Free cash flow",
			"Interest expense",
		];

		const result = interestCoverageCard(file).tableSeries?.map(
			({ name }) => name,
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("interestCoverageCard formatTick", () => {
	it("should write a true minus when the tick is negative", () => {
		const card = interestCoverageCard(fileWithLines({}));

		const expectedResult = "−5×";

		const result = card.formatTick?.(-5);

		expect(result).toBe(expectedResult);
	});
});

describe("formatMultiple", () => {
	it("should write one decimal and a true minus when the multiple is negative", () => {
		const expectedResult = "−0.4×";

		const result = formatMultiple(-0.43);

		expect(result).toBe(expectedResult);
	});
});

describe("cards at a chosen fiscal year", () => {
	it("should return the buckets of the chosen fiscal year when a year is given", () => {
		const file = fileWithLines(LADDER);

		const expectedResult = [1, 2, 3, 4, 5, 6];

		const result = maturityLadderCard(file, 0)?.data.series[0].points.map(
			({ value }) => value,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give the cash at the end of the chosen fiscal year when a year is given", () => {
		const file = fileWithLines({ ...LADDER, CashAndEquivalents: [7, 9] });

		const expectedResult = 7;

		const result = ladderLead(file, 0)?.cash;

		expect(result).toBe(expectedResult);
	});

	it("should name the chosen fiscal year when it has no debt maturities", () => {
		const file = fileWithLines({});

		const expectedResult = "No debt maturities · FY2025";

		const result = noLadderLine(file, 0);

		expect(result).toBe(expectedResult);
	});
});

describe("switchYears", () => {
	it("should offer every fiscal year oldest first when the file has fewer than five", () => {
		const file = fileWithLines({});

		const expectedResult = [
			{ index: 0, label: "FY2025" },
			{ index: 1, label: "FY2026" },
		];

		const result = switchYears(file);

		expect(result).toEqual(expectedResult);
	});

	it("should offer the latest five fiscal years when the file has more", () => {
		const file = fileWithYears(7);

		const expectedResult = [2, 3, 4, 5, 6];

		const result = switchYears(file).map(({ index }) => index);

		expect(result).toEqual(expectedResult);
	});
});

describe("pinnedYear", () => {
	it("should pin the end of the chosen fiscal year when the file holds it", () => {
		const file = fileWithYears(3);
		const expectedResult = ["2020-06-30"];

		const result = pinnedYear(file, 1);

		expect(result).toEqual(expectedResult);
	});

	it("should pin nothing when the file lacks the chosen fiscal year", () => {
		const file = fileWithYears(0);
		const expectedResult: string[] = [];

		const result = pinnedYear(file, -1);

		expect(result).toEqual(expectedResult);
	});
});

describe("yearCaption", () => {
	it("should name the fiscal year, its end and the currency when the file holds the year", () => {
		const file = fileWithYears(3);
		const expectedResult = `${file.financials.annual.periods[1]?.label} · 2020-06-30 · USD`;

		const result = yearCaption(file, 1);

		expect(result).toBe(expectedResult);
	});

	it("should give null when the file lacks the year", () => {
		const file = fileWithYears(3);
		const expectedResult = null;

		const result = yearCaption(file, 3);

		expect(result).toBe(expectedResult);
	});
});
