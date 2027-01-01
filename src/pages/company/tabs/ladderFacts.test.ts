import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import { ladderFigures } from "./ladderFacts";

/** The minimal company file, two fiscal years, with `lines` and `cash` as its cash and investments. */
function fileWith(
	lines: Record<string, (number | null)[]>,
	cash: (number | null)[] = [null, null],
) {
	const file = minimalCompanyFile();
	const { annual } = file.financials;
	return parseCompanyFile({
		...file,
		financials: {
			...file.financials,
			annual: {
				...annual,
				lines,
				metrics: { ...annual.metrics, cash_and_investments: cash },
			},
		},
	});
}

/** Returns the name and the value of each figure of the ladder. */
const amounts = (...input: Parameters<typeof ladderFigures>) =>
	ladderFigures(...input).map(({ label, value }) => [label, value]);

describe("ladderFigures", () => {
	it("should name each bucket and the cash when Apple files all of them", () => {
		const apple = parseCompanyFile(goldCompanyFiles.AAPL);

		const expectedResult = [
			["Debt due in FY2027", 9_991_000_000],
			["Debt due in FY2028", 9_300_000_000],
			["Debt due in FY2029", 5_175_000_000],
			["Debt due in FY2030", 4_956_000_000],
			["Debt due in FY2031", 3_750_000_000],
			["Debt due after FY2031", 45_506_000_000],
			["Cash and short-term investments", 56_722_000_000],
		];

		const result = amounts(apple);

		expect(result).toEqual(expectedResult);
	});

	it("should leave out a bucket when the company did not tag it", () => {
		const file = fileWith({
			DebtDueInYearOne: [1, null],
			DebtDueInYearTwo: [2, 20],
		});

		const expectedResult = ["DebtDueInYearTwo"];

		const result = ladderFigures(file).map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});

	it("should read the chosen fiscal year when it is not the latest", () => {
		const file = fileWith({ DebtDueInYearOne: [1, 10] });

		const expectedResult = [1];

		const result = ladderFigures(file, 0).map(({ value }) => value);

		expect(result).toEqual(expectedResult);
	});

	it("should give the investments alone when the file has no cash", () => {
		const file = fileWith({ ShortTermInvestments: [0, 25] });

		const expectedResult = [["Short-term investments", 25]];

		const result = amounts(file);

		expect(result).toEqual(expectedResult);
	});

	it("should give no figure when the file has no such fiscal year", () => {
		const file = fileWith({ DebtDueInYearOne: [1, 10] });

		const expectedResult: unknown[] = [];

		const result = ladderFigures(file, 2);

		expect(result).toEqual(expectedResult);
	});
});
