import { describe, expect, it } from "vitest";

import type { FinancialsBlock } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import {
	appliedRatio,
	balanceColumns,
	bandLabelPosition,
	bandLook,
	bandLines,
	blockLabel,
	columnsNote,
	drawsCalculatedValue,
	flooredHeights,
	rowHeights,
	changeInAYear,
	childrenOf,
	foldBack,
	formatRatio,
	lockedHint,
	openedParts,
	openWholeParts,
	ownsAndOwes,
	type PartsStack,
	partColor,
	partFaded,
	partLeftOut,
	pressRatio,
	type RatioValue,
	ratioChips,
	ratioNote,
	ratioRole,
	ratioValues,
	workingCapitalChip,
	type Stack,
	type StackPart,
	toggleOpen,
	workingCapitalOf,
	yearBefore,
} from "./balanceCards";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const annual = apple.financials.annual;
const latest = annual.periods.length - 1;
const readLatest = (line: string) => annual.line(line)[latest] ?? null;

/** Reads `lines`, and `null` for any other line. */
function readerOf(lines: Record<string, number>) {
	return (line: string) => lines[line] ?? null;
}

/** Apple's annual block with only `lines`, each a value per period. */
function blockOf(
	lines: Record<string, readonly (number | null)[]>,
): FinancialsBlock {
	return { ...annual, line: (line: string) => lines[line] ?? [] };
}

/** A part of a whole with `key`, a value of 10, and no children. */
function topPart(key: string, children: readonly StackPart[] = []): StackPart {
	return {
		key,
		label: key,
		value: 10,
		share: 0.1,
		row: null,
		children,
		parent: null,
		shade: 0,
		isCalculated: false,
	};
}

/** The child of `parent` at `shade`. */
function childPart(parent: string, shade: number): StackPart {
	return { ...topPart(`${parent}-${shade}`), parent, shade };
}

describe("ownsAndOwes", () => {
	it("should split total assets into parts that add up to it when no part is negative", () => {
		const { owns } = ownsAndOwes(readLatest);
		const expectedResult = owns.kind === "parts" ? owns.total : Number.NaN;

		const result =
			owns.kind === "parts"
				? owns.parts.reduce((sum, { value }) => sum + value, 0)
				: 0;

		expect(result).toBeCloseTo(expectedResult);
	});

	it("should hold the non-current assets as the rest of total assets when the file holds current assets", () => {
		const expectedResult = 40;

		const { owns } = ownsAndOwes(readerOf({ Assets: 100, CurrentAssets: 60 }));
		const result =
			owns.kind === "parts"
				? owns.parts.find(({ key }) => key === "nonCurrent")?.value
				: null;

		expect(result).toBe(expectedResult);
	});

	it("should put the parts side by side and name equity when equity is below zero", () => {
		const expectedResult = {
			kind: "sideBySide",
			reason:
				"Shareholders’ equity is below zero, so the parts draw side by side.",
		};

		const owes = ownsAndOwes(
			readerOf({
				Assets: 100,
				Liabilities: 120,
				Equity: -20,
				LiabilitiesAndEquity: 100,
				CurrentLiabilities: 50,
				LongTermDebt: 40,
			}),
		).owes;
		const result = {
			kind: owes.kind,
			reason: owes.kind === "parts" ? null : owes.reason,
		};

		expect(result).toEqual(expectedResult);
	});

	it("should hold the rest of the total in other liabilities and equity when the named parts fall short", () => {
		const expectedResult = 20;

		const { owes } = ownsAndOwes(
			readerOf({
				LiabilitiesAndEquity: 100,
				Liabilities: 50,
				CurrentLiabilities: 30,
				Equity: 30,
			}),
		);
		const result =
			owes.kind === "parts"
				? owes.parts.find(({ key }) => key === "otherClaims")?.value
				: null;

		expect(result).toBe(expectedResult);
	});

	it("should put the parts side by side when the named parts add up to more than the total", () => {
		const expectedResult =
			"The parts add up to more than the total liabilities and equity, so they draw side by side.";

		const { owes } = ownsAndOwes(
			readerOf({
				LiabilitiesAndEquity: 100,
				Liabilities: 80,
				Equity: 30,
				CurrentLiabilities: 50,
			}),
		);
		const result = owes.kind === "sideBySide" ? owes.reason : null;

		expect(result).toBe(expectedResult);
	});

	it("should say the total is not above zero when total assets are zero", () => {
		const expectedResult =
			"The total assets are not above zero, so the card draws no bar.";

		const { owns } = ownsAndOwes(readerOf({ Assets: 0 }));
		const result = owns.kind === "none" ? owns.reason : null;

		expect(result).toBe(expectedResult);
	});

	it("should add liabilities and equity when the file lacks their total", () => {
		const expectedResult = 100;

		const { owes } = ownsAndOwes(
			readerOf({ Assets: 100, Liabilities: 70, Equity: 30 }),
		);
		const result = owes.kind === "parts" ? owes.total : null;

		expect(result).toBe(expectedResult);
	});

	it("should leave out a part of zero when the current assets make up the whole", () => {
		const expectedResult = ["current"];

		const { owns } = ownsAndOwes(readerOf({ Assets: 100, CurrentAssets: 100 }));
		const result =
			owns.kind === "parts" ? owns.parts.map(({ key }) => key) : [];

		expect(result).toEqual(expectedResult);
	});

	it("should keep total assets in one part when the file lacks current assets", () => {
		const expectedResult = ["assets"];

		const { owns } = ownsAndOwes(readerOf({ Assets: 100 }));
		const result =
			owns.kind === "parts" ? owns.parts.map(({ key }) => key) : [];

		expect(result).toEqual(expectedResult);
	});

	it("should take the current liabilities from total liabilities when the file holds both", () => {
		const expectedResult = 40;

		const { owes } = ownsAndOwes(
			readerOf({ Liabilities: 70, CurrentLiabilities: 30, Equity: 30 }),
		);
		const result =
			owes.kind === "parts"
				? owes.parts.find(({ key }) => key === "nonCurrentLiabilities")?.value
				: null;

		expect(result).toBe(expectedResult);
	});

	it("should take the non-current liabilities from their line when the file lacks total liabilities", () => {
		const expectedResult = 40;

		const { owes } = ownsAndOwes(
			readerOf({
				LiabilitiesAndEquity: 100,
				CurrentLiabilities: 30,
				NonCurrentLiabilities: 40,
				Equity: 30,
			}),
		);
		const result =
			owes.kind === "parts"
				? owes.parts.find(({ key }) => key === "nonCurrentLiabilities")?.value
				: null;

		expect(result).toBe(expectedResult);
	});

	it("should give the working capital of the period when the file holds both current lines", () => {
		const expectedResult = { value: 10, ratio: 4 / 3 };

		const result = ownsAndOwes(
			readerOf({ CurrentAssets: 40, CurrentLiabilities: 30 }),
		).workingCapital;

		expect(result).toEqual(expectedResult);
	});

	it("should leave out the non-current liabilities when the file lacks both of their lines", () => {
		const expectedResult = ["currentLiabilities", "equity", "otherClaims"];

		const { owes } = ownsAndOwes(
			readerOf({
				LiabilitiesAndEquity: 100,
				CurrentLiabilities: 30,
				Equity: 30,
			}),
		);
		const result =
			owes.kind === "parts" ? owes.parts.map(({ key }) => key) : [];

		expect(result).toEqual(expectedResult);
	});

	it("should keep total liabilities in one part when the file lacks current liabilities", () => {
		const expectedResult = ["liabilities", "equity"];

		const { owes } = ownsAndOwes(readerOf({ Liabilities: 70, Equity: 30 }));
		const result =
			owes.kind === "parts" ? owes.parts.map(({ key }) => key) : [];

		expect(result).toEqual(expectedResult);
	});

	it("should draw no stack when the file lacks total assets", () => {
		const expectedResult = "none";

		const result = ownsAndOwes(readerOf({})).owns.kind;

		expect(result).toBe(expectedResult);
	});
});

/** The whole of `stack`, or an error when its parts do not stack. */
function partsOf(stack: Stack): PartsStack {
	if (stack.kind !== "parts") throw new Error(stack.reason);
	return stack;
}

/** Both wholes of a balance sheet that stack, read from `lines`. */
function wholesOf(lines: Record<string, number>) {
	const { owns, owes } = ownsAndOwes(readerOf(lines));
	return [partsOf(owns), partsOf(owes)] as const;
}

describe("balanceColumns", () => {
	it("should start each part where the part above it ends when a column holds several parts", () => {
		const expectedResult = [
			{ key: "current", top: 0, height: 0.4 },
			{ key: "nonCurrent", top: 0.4, height: 0.6 },
		];

		const [owns, owes] = wholesOf({
			Assets: 100,
			CurrentAssets: 40,
			Liabilities: 70,
			CurrentLiabilities: 30,
			Equity: 30,
		});
		const result = balanceColumns(owns, owes).owns.map(
			({ part, top, height }) => ({ key: part.key, top, height }),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should scale both columns to the larger whole when the wholes differ", () => {
		const expectedResult = 0.5;

		const [owns, owes] = wholesOf({
			Assets: 100,
			Liabilities: 30,
			Equity: 20,
			LiabilitiesAndEquity: 50,
		});
		const result = balanceColumns(owns, owes).owes.reduce(
			(sum, { height }) => sum + height,
			0,
		);

		expect(result).toBeCloseTo(expectedResult);
	});

	it("should span the band from the smaller current part to the larger when both columns hold one", () => {
		const expectedResult = {
			top: 0.3,
			bottom: 0.4,
			label: "below",
			thin: false,
		};

		const [owns, owes] = wholesOf({
			Assets: 100,
			CurrentAssets: 40,
			Liabilities: 70,
			CurrentLiabilities: 30,
			Equity: 30,
		});
		const result = balanceColumns(owns, owes).band;

		expect(result).toEqual(expectedResult);
	});

	it("should put the band label above the band when the band ends near the bottom", () => {
		const expectedResult = "above";

		const [owns, owes] = wholesOf({
			Assets: 100,
			CurrentAssets: 95,
			Liabilities: 70,
			CurrentLiabilities: 30,
			Equity: 30,
		});
		const result = balanceColumns(owns, owes).band?.label;

		expect(result).toBe(expectedResult);
	});

	it("should put the band label inside the band when the band is too tall for room above or under it", () => {
		const expectedResult = "inside";

		const [owns, owes] = wholesOf({
			Assets: 100,
			CurrentAssets: 95,
			Liabilities: 70,
			CurrentLiabilities: 8,
			Equity: 30,
		});
		const result = balanceColumns(owns, owes).band?.label;

		expect(result).toBe(expectedResult);
	});

	it("should draw the band as one rule when the current parts are 1% of the column apart", () => {
		const expectedResult = true;

		const [owns, owes] = wholesOf({
			Assets: 100,
			CurrentAssets: 40,
			Liabilities: 70,
			CurrentLiabilities: 39,
			Equity: 30,
		});
		const result = balanceColumns(owns, owes).band?.thin;

		expect(result).toBe(expectedResult);
	});

	it("should draw the band with stripes when the current parts are 2% of the column apart", () => {
		const expectedResult = false;

		const [owns, owes] = wholesOf({
			Assets: 100,
			CurrentAssets: 42,
			Liabilities: 70,
			CurrentLiabilities: 40,
			Equity: 30,
		});
		const result = balanceColumns(owns, owes).band?.thin;

		expect(result).toBe(expectedResult);
	});

	it("should draw no band when the file lacks current liabilities", () => {
		const expectedResult = null;

		const [owns, owes] = wholesOf({
			Assets: 100,
			CurrentAssets: 40,
			Liabilities: 70,
			Equity: 30,
		});
		const result = balanceColumns(owns, owes).band;

		expect(result).toBe(expectedResult);
	});
});

describe("ratioRole", () => {
	it("should put the current assets above the line when the ratio is the current ratio", () => {
		const expectedResult = "numerator";

		const result = ratioRole({ key: "current", parent: null }, "current");

		expect(result).toBe(expectedResult);
	});

	it("should put the current liabilities below the line when the ratio is the current ratio", () => {
		const expectedResult = "denominator";

		const result = ratioRole(
			{ key: "currentLiabilities", parent: null },
			"current",
		);

		expect(result).toBe(expectedResult);
	});

	it("should keep a part of the open current assets above the line when the ratio is the current ratio", () => {
		const expectedResult = "numerator";

		const result = ratioRole(
			{ key: "CashAndEquivalents", parent: "current" },
			"current",
		);

		expect(result).toBe(expectedResult);
	});

	it("should leave the inventory out when the ratio is the quick ratio", () => {
		const expectedResult = "leftOut";

		const result = ratioRole({ key: "Inventory", parent: "current" }, "quick");

		expect(result).toBe(expectedResult);
	});

	it("should put the receivables above the line when the ratio is the quick ratio", () => {
		const expectedResult = "numerator";

		const result = ratioRole(
			{ key: "AccountsReceivable", parent: "current" },
			"quick",
		);

		expect(result).toBe(expectedResult);
	});

	it("should leave the receivables out when the ratio is the cash ratio", () => {
		const expectedResult = "leftOut";

		const result = ratioRole(
			{ key: "AccountsReceivable", parent: "current" },
			"cash",
		);

		expect(result).toBe(expectedResult);
	});

	it("should keep a row of the open current liabilities below the line when the ratio is the cash ratio", () => {
		const expectedResult = "denominator";

		const result = ratioRole(
			{ key: "AccountsPayable", parent: "currentLiabilities" },
			"cash",
		);

		expect(result).toBe(expectedResult);
	});

	it("should put the non-current liabilities above the line when the ratio is liabilities to equity", () => {
		const expectedResult = "numerator";

		const result = ratioRole(
			{ key: "nonCurrentLiabilities", parent: null },
			"liabilitiesToEquity",
		);

		expect(result).toBe(expectedResult);
	});

	it("should keep a row of the open equity below the line when the ratio is liabilities to equity", () => {
		const expectedResult = "denominator";

		const result = ratioRole(
			{ key: "RetainedEarnings", parent: "equity" },
			"liabilitiesToEquity",
		);

		expect(result).toBe(expectedResult);
	});

	it("should leave the other liabilities and equity out when the ratio is liabilities to equity", () => {
		const expectedResult = "other";

		const result = ratioRole(
			{ key: "otherClaims", parent: null },
			"liabilitiesToEquity",
		);

		expect(result).toBe(expectedResult);
	});

	it("should put a lone total liabilities above the line when the ratio is liabilities to equity", () => {
		const expectedResult = "numerator";

		const result = ratioRole(
			{ key: "liabilities", parent: null },
			"liabilitiesToEquity",
		);

		expect(result).toBe(expectedResult);
	});

	it("should leave the equity out when the ratio is the current ratio", () => {
		const expectedResult = "other";

		const result = ratioRole({ key: "equity", parent: null }, "current");

		expect(result).toBe(expectedResult);
	});
});

describe("formatRatio", () => {
	it("should write two decimals and a times sign when the ratio is a whole number", () => {
		const expectedResult = "2.00×";

		const result = formatRatio(2);

		expect(result).toBe(expectedResult);
	});
});

describe("ratioValues", () => {
	const withRows = {
		Assets: 100,
		CurrentAssets: 40,
		CashAndEquivalents: 10,
		ShortTermInvestments: 5,
		AccountsReceivable: 10,
		Inventory: 10,
		Liabilities: 70,
		CurrentLiabilities: 20,
		Equity: 30,
	};

	it("should give the current, the quick, and the cash ratio when the current assets hold their rows", () => {
		const expectedResult = [
			{ ratio: "current", value: 2 },
			{ ratio: "quick", value: 1.25 },
			{ ratio: "cash", value: 0.75 },
			{ ratio: "liabilitiesToEquity", value: 70 / 30 },
		];

		const result = ratioValues(ownsAndOwes(readerOf(withRows)));

		expect(result).toEqual(expectedResult);
	});

	it("should give the current ratio alone when the current assets hold none of the counted rows", () => {
		const expectedResult = [
			{ ratio: "current", value: 2 },
			{ ratio: "liabilitiesToEquity", value: 70 / 30 },
		];

		const result = ratioValues(
			ownsAndOwes(
				readerOf({
					Assets: 100,
					CurrentAssets: 40,
					Liabilities: 70,
					CurrentLiabilities: 20,
					Equity: 30,
				}),
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give no quick ratio when the file lacks the receivables", () => {
		const { AccountsReceivable: _, ...withoutReceivables } = withRows;
		const expectedResult = [
			{ ratio: "current", value: 2 },
			{ ratio: "cash", value: 0.75 },
			{ ratio: "liabilitiesToEquity", value: 70 / 30 },
		];

		const result = ratioValues(ownsAndOwes(readerOf(withoutReceivables)));

		expect(result).toEqual(expectedResult);
	});

	it("should count a held line of zero when the file states the short-term investments as zero", () => {
		const expectedResult = [
			{ ratio: "current", value: 2 },
			{ ratio: "quick", value: 1 },
			{ ratio: "cash", value: 0.5 },
			{ ratio: "liabilitiesToEquity", value: 70 / 30 },
		];

		const result = ratioValues(
			ownsAndOwes(readerOf({ ...withRows, ShortTermInvestments: 0 })),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give the current ratio alone when the named rows add up to more than the current assets", () => {
		const expectedResult = [
			{ ratio: "current", value: 2 },
			{ ratio: "liabilitiesToEquity", value: 70 / 30 },
		];

		const result = ratioValues(
			ownsAndOwes(readerOf({ ...withRows, Inventory: 20 })),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give no liabilities to equity when the equity is zero", () => {
		const expectedResult = ["current", "quick", "cash"];

		const result = ratioValues(
			ownsAndOwes(readerOf({ ...withRows, Liabilities: 100, Equity: 0 })),
		).map(({ ratio }) => ratio);

		expect(result).toEqual(expectedResult);
	});

	it("should give no liabilities to equity when the file holds no liabilities line", () => {
		const expectedResult: RatioValue[] = [];

		const result = ratioValues(
			ownsAndOwes(
				readerOf({ Assets: 100, LiabilitiesAndEquity: 100, Equity: 30 }),
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give no liabilities to equity when the file holds the current liabilities alone", () => {
		const { Liabilities: _, ...withoutTotal } = withRows;
		const expectedResult = ["current", "quick", "cash"];

		const result = ratioValues(
			ownsAndOwes(readerOf({ ...withoutTotal, LiabilitiesAndEquity: 100 })),
		).map(({ ratio }) => ratio);

		expect(result).toEqual(expectedResult);
	});

	it("should add the current and the non-current liabilities when the file lacks the total", () => {
		const { Liabilities: _, ...withoutTotal } = withRows;
		const expectedResult = { ratio: "liabilitiesToEquity", value: 70 / 30 };

		const result = ratioValues(
			ownsAndOwes(
				readerOf({
					...withoutTotal,
					NonCurrentLiabilities: 50,
					LiabilitiesAndEquity: 100,
				}),
			),
		).at(-1);

		expect(result).toEqual(expectedResult);
	});

	it("should give no ratio when a whole draws side by side", () => {
		const expectedResult: RatioValue[] = [];

		const result = ratioValues(
			ownsAndOwes(readerOf({ ...withRows, Liabilities: 110, Equity: -10 })),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give liabilities to equity alone when the file lacks the current liabilities", () => {
		const { CurrentLiabilities: _, ...withoutCurrentLiabilities } = withRows;
		const expectedResult = [{ ratio: "liabilitiesToEquity", value: 70 / 30 }];

		const result = ratioValues(
			ownsAndOwes(readerOf(withoutCurrentLiabilities)),
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("bandLines", () => {
	const format = (value: number) => `$${value}B`;

	it("should name the ratio alone when a ratio is on", () => {
		const expectedResult = ["Quick ratio", "0.60×"];

		const result = bandLines(
			{ value: -5, ratio: 0.8 },
			{ ratio: "quick", value: 0.6 },
			format,
		).map(({ text }) => text);

		expect(result).toEqual(expectedResult);
	});

	it("should state a negative working capital with its sign when no ratio is on", () => {
		const expectedResult = ["Working capital", "$-5B"];

		const result = bandLines({ value: -5, ratio: 0.8 }, null, format).map(
			({ text }) => text,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should leave the current ratio to its chip when no ratio is on", () => {
		const expectedResult = ["Working capital", "$5B"];

		const result = bandLines({ value: 5, ratio: 1.2 }, null, format).map(
			({ text }) => text,
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("workingCapitalChip", () => {
	const format = (value: number) => `$${value}B`;

	it("should be on when no ratio applies", () => {
		const expectedResult = true;

		const result = workingCapitalChip(
			{ value: 5, ratio: 1.2 },
			null,
			format,
		).on;

		expect(result).toBe(expectedResult);
	});

	it("should be off when a ratio applies", () => {
		const expectedResult = false;

		const result = workingCapitalChip(
			{ value: 5, ratio: 1.2 },
			{ ratio: "current", value: 1.2 },
			format,
		).on;

		expect(result).toBe(expectedResult);
	});

	it("should write the working capital with the format of the card when it names its value", () => {
		const expectedResult = "$-5B";

		const result = workingCapitalChip(
			{ value: -5, ratio: 0.8 },
			null,
			format,
		).value;

		expect(result).toBe(expectedResult);
	});
});

const VALUES: readonly RatioValue[] = [
	{ ratio: "current", value: 2 },
	{ ratio: "quick", value: 1.25 },
	{ ratio: "cash", value: 0.75 },
];

describe("appliedRatio", () => {
	it("should apply the picked ratio when the period states it", () => {
		const expectedResult = { ratio: "current", value: 2 };

		const result = appliedRatio("current", VALUES, new Set());

		expect(result).toEqual(expectedResult);
	});

	it("should apply no ratio when the period does not state the picked ratio", () => {
		const expectedResult = null;

		const result = appliedRatio(
			"quick",
			VALUES.slice(0, 1),
			new Set(["current"]),
		);

		expect(result).toBe(expectedResult);
	});

	it("should apply no ratio when the part that the ratio needs is folded", () => {
		const expectedResult = null;

		const result = appliedRatio("cash", VALUES, new Set());

		expect(result).toBe(expectedResult);
	});

	it("should apply the cash ratio when the current assets are open", () => {
		const expectedResult = { ratio: "cash", value: 0.75 };

		const result = appliedRatio("cash", VALUES, new Set(["current"]));

		expect(result).toEqual(expectedResult);
	});
});

describe("ratioChips", () => {
	it("should put each sum of lines in parentheses when the chips name their formulas", () => {
		const expectedResult = [
			"Current assets ÷ Current liabilities",
			"(Cash, short-term investments and receivables) ÷ Current liabilities",
			"(Cash and short-term investments) ÷ Current liabilities",
		];

		const result = ratioChips(VALUES, null, new Set()).map(
			({ formula }) => formula,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should lock the quick and the cash chip when the current assets are folded", () => {
		const expectedResult = ["ready", "locked", "locked"];

		const result = ratioChips(VALUES, null, new Set()).map(
			({ state }) => state,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should mark the applied chip on when the current assets are open", () => {
		const expectedResult = ["ready", "on", "ready"];

		const result = ratioChips(
			VALUES,
			{ ratio: "quick", value: 1.25 },
			new Set(["current"]),
		).map(({ state }) => state);

		expect(result).toEqual(expectedResult);
	});

	it("should write the value of each chip with two decimals when it builds the chips", () => {
		const expectedResult = ["2.00×", "1.25×", "0.75×"];

		const result = ratioChips(VALUES, null, new Set()).map(
			({ value }) => value,
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("lockedHint", () => {
	it("should name the locked chips when the current assets are folded", () => {
		const expectedResult =
			"A press on Quick ratio or Cash ratio opens the current assets.";

		const result = lockedHint(ratioChips(VALUES, null, new Set()));

		expect(result).toBe(expectedResult);
	});

	it("should name the one locked chip when the period states no cash ratio", () => {
		const expectedResult = "A press on Quick ratio opens the current assets.";

		const result = lockedHint(ratioChips(VALUES.slice(0, 2), null, new Set()));

		expect(result).toBe(expectedResult);
	});

	it("should give no hint when no chip is locked", () => {
		const expectedResult = null;

		const result = lockedHint(ratioChips(VALUES, null, new Set(["current"])));

		expect(result).toBe(expectedResult);
	});
});

describe("pressRatio", () => {
	it("should turn the ratio off when the chip is on", () => {
		const expectedResult = null;

		const result = pressRatio({ ratio: "quick", state: "on" }, new Set()).ratio;

		expect(result).toBe(expectedResult);
	});

	it("should open the current assets when the chip is locked", () => {
		const expectedResult = new Set(["equity", "current"]);

		const result = pressRatio(
			{ ratio: "cash", state: "locked" },
			new Set(["equity"]),
		).open;

		expect(result).toEqual(expectedResult);
	});

	it("should keep the open parts when the ratio needs no open part", () => {
		const expectedResult = new Set(["equity"]);

		const result = pressRatio(
			{ ratio: "current", state: "ready" },
			new Set(["equity"]),
		).open;

		expect(result).toEqual(expectedResult);
	});

	it("should turn the picked ratio on when its chip is locked", () => {
		const expectedResult = "quick";

		const result = pressRatio(
			{ ratio: "quick", state: "locked" },
			new Set(),
		).ratio;

		expect(result).toBe(expectedResult);
	});

	it("should turn the ratio on when the chip is ready", () => {
		const expectedResult = "current";

		const result = pressRatio(
			{ ratio: "current", state: "ready" },
			new Set(),
		).ratio;

		expect(result).toBe(expectedResult);
	});
});

describe("partLeftOut", () => {
	it("should hatch a row of the current assets when the quick ratio leaves it out", () => {
		const expectedResult = true;

		const result = partLeftOut(
			{ key: "Inventory", parent: "current" },
			null,
			"quick",
		);

		expect(result).toBe(expectedResult);
	});

	it("should hatch no row when a part is under the pointer", () => {
		const expectedResult = false;

		const result = partLeftOut(
			{ key: "Inventory", parent: "current" },
			"Inventory",
			"quick",
		);

		expect(result).toBe(expectedResult);
	});

	it("should hatch no row when no ratio is on", () => {
		const expectedResult = false;

		const result = partLeftOut(
			{ key: "Inventory", parent: "current" },
			null,
			null,
		);

		expect(result).toBe(expectedResult);
	});
});

describe("partFaded", () => {
	it("should fade a part when another part is under the pointer", () => {
		const expectedResult = true;

		const result = partFaded(
			{ key: "current", parent: null },
			"equity",
			"current",
		);

		expect(result).toBe(expectedResult);
	});

	it("should keep the part under the pointer in color when a ratio leaves it out", () => {
		const expectedResult = false;

		const result = partFaded(
			{ key: "equity", parent: null },
			"equity",
			"current",
		);

		expect(result).toBe(expectedResult);
	});

	it("should fade a part outside the ratio when no part is under the pointer", () => {
		const expectedResult = true;

		const result = partFaded({ key: "equity", parent: null }, null, "current");

		expect(result).toBe(expectedResult);
	});

	it("should keep a part of the ratio in color when no part is under the pointer", () => {
		const expectedResult = false;

		const result = partFaded(
			{ key: "currentLiabilities", parent: null },
			null,
			"current",
		);

		expect(result).toBe(expectedResult);
	});

	it("should fade no part when no part is under the pointer and no ratio is on", () => {
		const expectedResult = false;

		const result = partFaded({ key: "equity", parent: null }, null, null);

		expect(result).toBe(expectedResult);
	});
});

describe("bandLook", () => {
	it("should span the band with stripes when it is not thin", () => {
		const expectedResult = {
			className: "border-y border-foreground bg-stripe",
			style: { top: "25%", height: "25%" },
		};

		const result = bandLook({
			top: 0.25,
			bottom: 0.5,
			label: "below",
			thin: false,
		});

		expect(result).toEqual(expectedResult);
	});

	it("should draw one rule at the middle of the band when it is thin", () => {
		const expectedResult = {
			className: "h-px -translate-y-1/2 bg-foreground",
			style: { top: "40.5%" },
		};

		const result = bandLook({
			top: 0.4,
			bottom: 0.41,
			label: "below",
			thin: true,
		});

		expect(result).toEqual(expectedResult);
	});
});

describe("bandLabelPosition", () => {
	it("should place the label under the band when it fits there", () => {
		const expectedResult = { top: "calc(40% + 0.25rem)" };

		const result = bandLabelPosition({
			top: 0.3,
			bottom: 0.4,
			label: "below",
			thin: false,
		});

		expect(result).toEqual(expectedResult);
	});

	it("should place the label above the band when it does not fit under it", () => {
		const expectedResult = { bottom: "calc(75% + 0.25rem)" };

		const result = bandLabelPosition({
			top: 0.25,
			bottom: 0.95,
			label: "above",
			thin: false,
		});

		expect(result).toEqual(expectedResult);
	});

	it("should center the label in the band when it goes inside", () => {
		const expectedResult = { top: "50%", transform: "translateY(-50%)" };

		const result = bandLabelPosition({
			top: 0.1,
			bottom: 0.9,
			label: "inside",
			thin: false,
		});

		expect(result).toEqual(expectedResult);
	});
});

describe("partColor", () => {
	it("should give 65% hue when the part is current", () => {
		const expectedResult =
			"color-mix(in oklab, var(--chart-4) 65%, var(--card))";

		const result = partColor(topPart("currentLiabilities"));

		expect(result).toBe(expectedResult);
	});

	it("should mix the hue into the card when the part is not current", () => {
		const expectedResult =
			"color-mix(in oklab, var(--chart-2) 45%, var(--card))";

		const result = partColor(topPart("equity"));

		expect(result).toBe(expectedResult);
	});

	it("should give the assets the blue of chart-1 when the part is the current assets", () => {
		const expectedResult =
			"color-mix(in oklab, var(--chart-1) 65%, var(--card))";

		const result = partColor(topPart("current"));

		expect(result).toBe(expectedResult);
	});

	it("should take chart-5 when the key names no part", () => {
		const expectedResult =
			"color-mix(in oklab, var(--chart-5) 45%, var(--card))";

		const result = partColor(topPart("unknown"));

		expect(result).toBe(expectedResult);
	});

	it("should give 65% hue when the child stands first under a current part", () => {
		const expectedResult =
			"color-mix(in oklab, var(--chart-1) 65%, var(--card))";

		const result = partColor(childPart("current", 0));

		expect(result).toBe(expectedResult);
	});

	it("should step the hue down by 15 when the child stands second", () => {
		const expectedResult =
			"color-mix(in oklab, var(--chart-1) 50%, var(--card))";

		const result = partColor(childPart("current", 1));

		expect(result).toBe(expectedResult);
	});

	it("should give the share of the part when the child stands first under a non-current part", () => {
		const expectedResult =
			"color-mix(in oklab, var(--chart-4) 45%, var(--card))";

		const result = partColor(childPart("nonCurrentLiabilities", 0));

		expect(result).toBe(expectedResult);
	});

	it("should keep at least 20% hue when the child stands far down", () => {
		const expectedResult =
			"color-mix(in oklab, var(--chart-4) 20%, var(--card))";

		const result = partColor(childPart("nonCurrentLiabilities", 4));

		expect(result).toBe(expectedResult);
	});
});

describe("workingCapitalOf", () => {
	it("should subtract the current liabilities from the current assets when both are present", () => {
		const expectedResult = { value: 20, ratio: 1.5 };

		const result = workingCapitalOf(60, 40);

		expect(result).toEqual(expectedResult);
	});

	it("should give no ratio when the current liabilities are zero", () => {
		const expectedResult = null;

		const result = workingCapitalOf(60, 0)?.ratio;

		expect(result).toBe(expectedResult);
	});

	it("should give no working capital when the file lacks current liabilities", () => {
		const expectedResult = null;

		const result = workingCapitalOf(60, null);

		expect(result).toBe(expectedResult);
	});
});

describe("yearBefore", () => {
	it("should step back four quarters when the view is quarterly", () => {
		const expectedResult = 4;

		const result = yearBefore("quarterly", 8);

		expect(result).toBe(expectedResult);
	});

	it("should give no period when the file starts within the year", () => {
		const expectedResult = null;

		const result = yearBefore("quarterly", 3);

		expect(result).toBe(expectedResult);
	});
});

describe("changeInAYear", () => {
	it("should subtract the equity of the year before when both years hold it", () => {
		const equity = annual.line("Equity");
		const expectedResult =
			(equity[latest] ?? Number.NaN) - (equity[latest - 1] ?? Number.NaN);

		const result = changeInAYear(annual, "annual", latest).find(
			({ key }) => key === "equity",
		)?.change;

		expect(result).toBeCloseTo(expectedResult);
	});

	it("should count a missing half as zero when the other half of a summed line is present", () => {
		const block = blockOf({
			CashAndEquivalents: [10, 15],
			ShortTermInvestments: [5, null],
		});
		const expectedResult = 0;

		const result = changeInAYear(block, "annual", 1).find(
			({ key }) => key === "cash",
		)?.change;

		expect(result).toBe(expectedResult);
	});

	it("should give no change when both halves of a summed line are missing in a year", () => {
		const block = blockOf({
			CashAndEquivalents: [10, null],
			ShortTermInvestments: [5, null],
		});
		const expectedResult = null;

		const result = changeInAYear(block, "annual", 1).find(
			({ key }) => key === "cash",
		)?.change;

		expect(result).toBe(expectedResult);
	});

	it("should state the change of the total long-term debt and name the row of the long-term debt when the long-term part ends before the total", () => {
		const block = blockOf({
			LongTermDebt: [40, null],
			LongTermDebtIncludingCurrentMaturities: [45, 55],
		});
		const expectedResult = {
			label: "Total long-term debt",
			change: 10,
			row: "LongTermDebt",
		};

		const row = changeInAYear(block, "annual", 1).find(
			({ key }) => key === "debt",
		);
		const result = {
			label: row?.label,
			change: row?.change,
			row: row?.row,
		};

		expect(result).toEqual(expectedResult);
	});

	it("should light the row of the intangible assets when Apple reports no goodwill", () => {
		const expectedResult = "IntangibleAssets";

		const result = changeInAYear(annual, "annual", latest).find(
			({ key }) => key === "intangible",
		)?.row;

		expect(result).toBe(expectedResult);
	});

	it("should give no rows when the period is the first of the file", () => {
		const expectedResult: unknown[] = [];

		const result = changeInAYear(annual, "annual", 0);

		expect(result).toEqual(expectedResult);
	});
});

describe("childrenOf", () => {
	const read = readerOf({
		CurrentAssets: 60,
		CashAndEquivalents: 20,
		AccountsReceivable: 15,
	});
	const current = { ...topPart("current"), value: 60 };

	it("should hold the rest of the part in its other row when the file names some rows", () => {
		const expectedResult = [
			["CashAndEquivalents", 20],
			["AccountsReceivable", 15],
			["otherCurrentAssets", 25],
		];

		const result = childrenOf(current, 100, read).map(({ key, value }) => [
			key,
			value,
		]);

		expect(result).toEqual(expectedResult);
	});

	it("should name the part as the parent of each child when the part opens", () => {
		const expectedResult = ["current", "current", "current"];

		const result = childrenOf(current, 100, read).map(({ parent }) => parent);

		expect(result).toEqual(expectedResult);
	});

	it("should light the row of the intangible assets when the file lacks goodwill", () => {
		const nonCurrent = { ...topPart("nonCurrent"), value: 60 };
		const expectedResult = "IntangibleAssets";

		const result = childrenOf(
			nonCurrent,
			100,
			readerOf({ IntangibleAssets: 25 }),
		)[0]?.row;

		expect(result).toBe(expectedResult);
	});

	it("should light the total equity when the pointer is on the rest of the equity", () => {
		const equity = { ...topPart("equity"), value: 60 };
		const expectedResult = { label: "All other equity", row: "Equity" };

		const { label, row } = childrenOf(
			equity,
			100,
			readerOf({ RetainedEarnings: 25 }),
		)[1];
		const result = { label, row };

		expect(result).toEqual(expectedResult);
	});

	it("should name the accumulated balance in full when the equity opens", () => {
		const equity = { ...topPart("equity"), value: 60 };
		const expectedResult = "Accumulated other comprehensive income";

		const result = childrenOf(
			equity,
			100,
			readerOf({ AccumulatedOtherComprehensiveIncome: 5 }),
		)[0]?.label;

		expect(result).toBe(expectedResult);
	});

	it("should give no children when the file names no row under the part", () => {
		const expectedResult: StackPart[] = [];

		const result = childrenOf(current, 100, readerOf({ CurrentAssets: 60 }));

		expect(result).toEqual(expectedResult);
	});

	it("should give no children when the named rows add up to more than the part", () => {
		const expectedResult: StackPart[] = [];

		const result = childrenOf(
			current,
			100,
			readerOf({ CashAndEquivalents: 70 }),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give no children when a named row is below zero", () => {
		const expectedResult: StackPart[] = [];

		const result = childrenOf(
			{ ...topPart("equity"), value: 60 },
			100,
			readerOf({ Equity: 60, RetainedEarnings: -10 }),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give no children when the part has no row in the balance sheet tree", () => {
		const expectedResult: StackPart[] = [];

		const result = childrenOf(topPart("otherClaims"), 100, read);

		expect(result).toEqual(expectedResult);
	});

	it("should give Apple's current assets their five rows when the file is Apple's", () => {
		const { owns } = ownsAndOwes(readLatest);
		const expectedResult = [
			"CashAndEquivalents",
			"ShortTermInvestments",
			"AccountsReceivable",
			"Inventory",
			"otherCurrentAssets",
		];

		const result =
			owns.kind === "parts"
				? owns.parts
						.find(({ key }) => key === "current")
						?.children.map(({ key }) => key)
				: [];

		expect(result).toEqual(expectedResult);
	});
});

describe("openedParts", () => {
	const children = [childPart("current", 0), childPart("current", 1)];
	const parts = [topPart("current", children), topPart("nonCurrent")];

	it("should put the children in place of a part when the part is open", () => {
		const expectedResult = ["current-0", "current-1", "nonCurrent"];

		const result = openedParts(parts, new Set(["current"])).map(
			({ key }) => key,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep a part whole when it is open but has no children", () => {
		const expectedResult = ["current", "nonCurrent"];

		const result = openedParts(parts, new Set(["nonCurrent"])).map(
			({ key }) => key,
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("blockLabel", () => {
	it("should write the name and the amount when the part takes 15% of the column", () => {
		const expectedResult = "full";

		const result = blockLabel(0.15);

		expect(result).toBe(expectedResult);
	});

	it("should write the name alone when the part takes 8% of the column", () => {
		const expectedResult = "name";

		const result = blockLabel(0.08);

		expect(result).toBe(expectedResult);
	});

	it("should write the name in a small type when the part takes 5% to 8% of the column", () => {
		const expectedResult = "small";

		const result = blockLabel(0.07);

		expect(result).toBe(expectedResult);
	});

	it("should write nothing when the part takes less than 5% of the column", () => {
		const expectedResult = "none";

		const result = blockLabel(0.04);

		expect(result).toBe(expectedResult);
	});
});

describe("drawsCalculatedValue", () => {
	const bank = {
		Assets: 100,
		Liabilities: 90,
		Equity: 10,
		LiabilitiesAndEquity: 100,
	};
	const NO_PART = new Set<string>();

	it.each<{
		expectedResult: boolean;
		when: string;
		lines: Record<string, number>;
	}>([
		{ expectedResult: false, when: "a bank files each part", lines: bank },
		{
			expectedResult: true,
			when: "the liabilities and the equity leave a rest",
			lines: { ...bank, Equity: 8 },
		},
		{
			expectedResult: true,
			when: "the non-current assets are the rest of the total",
			lines: { ...bank, CurrentAssets: 60 },
		},
		{
			expectedResult: true,
			when: "the non-current liabilities are the rest of the liabilities",
			lines: { ...bank, CurrentLiabilities: 40 },
		},
		{
			expectedResult: false,
			when: "the file holds the non-current liabilities but no total",
			lines: {
				Assets: 100,
				CurrentLiabilities: 40,
				NonCurrentLiabilities: 50,
				Equity: 10,
				LiabilitiesAndEquity: 100,
			},
		},
		{
			expectedResult: false,
			when: "the file holds the non-current liabilities next to the total",
			lines: { ...bank, CurrentLiabilities: 40, NonCurrentLiabilities: 50 },
		},
		{
			expectedResult: false,
			when: "the file holds the non-current assets next to the total",
			lines: { ...bank, CurrentAssets: 60, NonCurrentAssets: 40 },
		},
		{
			expectedResult: true,
			when: "the picture states the working capital",
			lines: {
				Assets: 100,
				CurrentAssets: 100,
				CurrentLiabilities: 90,
				Equity: 10,
				LiabilitiesAndEquity: 100,
			},
		},
		{
			expectedResult: true,
			when: "the parts draw side by side with their shares",
			lines: { ...bank, Liabilities: 120, Equity: -20 },
		},
		{
			expectedResult: true,
			when: "the file holds the assets alone, so a table states the share",
			lines: { Assets: 100 },
		},
		{ expectedResult: false, when: "the file holds no whole", lines: {} },
	])(
		"should return $expectedResult when $when",
		({ expectedResult, lines }) => {
			const result = drawsCalculatedValue(
				ownsAndOwes(readerOf(lines)),
				NO_PART,
				null,
			);

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		{ expectedResult: true, when: "leave a rest", retained: 7 },
		{ expectedResult: false, when: "add up to it", retained: 10 },
	])(
		"should return $expectedResult when the filed rows of the open equity $when",
		({ expectedResult, retained }) => {
			const stacks = ownsAndOwes(
				readerOf({ ...bank, RetainedEarnings: retained }),
			);

			const result = drawsCalculatedValue(stacks, new Set(["equity"]), null);

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		{ expectedResult: true, when: "holds two lines", intangibles: 15 },
		{ expectedResult: false, when: "holds one line", intangibles: null },
	])(
		"should return $expectedResult when the open sum of goodwill $when",
		({ expectedResult, intangibles }) => {
			const stacks = ownsAndOwes(
				readerOf({
					...bank,
					CurrentAssets: 60,
					Goodwill: intangibles === null ? 40 : 40 - intangibles,
					...(intangibles === null ? {} : { IntangibleAssets: intangibles }),
				}),
			);

			const result = drawsCalculatedValue(
				stacks,
				new Set(["nonCurrent"]),
				null,
			);

			expect(result).toBe(expectedResult);
		},
	);

	it("should return true when a ratio is on", () => {
		const stacks = ownsAndOwes(readerOf(bank));
		const [ratio = null] = ratioValues(stacks);
		const expectedResult = true;

		const result = drawsCalculatedValue(stacks, NO_PART, ratio);

		expect(result).toBe(expectedResult);
	});
});

describe("toggleOpen", () => {
	const current = topPart("current", [childPart("current", 0)]);

	it("should open a part when it has children and is closed", () => {
		const expectedResult = ["current"];

		const result = [...toggleOpen(new Set(), current)];

		expect(result).toEqual(expectedResult);
	});

	it("should fold a part back when it is open", () => {
		const expectedResult: string[] = [];

		const result = [...toggleOpen(new Set(["current"]), current)];

		expect(result).toEqual(expectedResult);
	});

	it("should fold the parent back when the part is a child", () => {
		const expectedResult = ["equity"];

		const result = [
			...toggleOpen(new Set(["current", "equity"]), childPart("current", 2)),
		];

		expect(result).toEqual(expectedResult);
	});

	it("should change nothing when the part has no children", () => {
		const open = new Set(["equity"]);
		const expectedResult = open;

		const result = toggleOpen(open, topPart("nonCurrent"));

		expect(result).toBe(expectedResult);
	});
});

describe("foldBack", () => {
	it("should keep the other open parts when one folds back", () => {
		const expectedResult = ["equity"];

		const result = [...foldBack(new Set(["current", "equity"]), "current")];

		expect(result).toEqual(expectedResult);
	});
});

describe("openWholeParts", () => {
	const owns: Stack = {
		kind: "parts",
		label: "What it owns",
		total: 20,
		parts: [
			topPart("current", [childPart("current", 0)]),
			topPart("nonCurrent"),
		],
	};
	const none: Stack = { kind: "none", label: "What it owes", reason: "None" };

	it("should list an open part with children when its whole stacks", () => {
		const expectedResult = ["current"];

		const result = openWholeParts([owns, none], new Set(["current"])).map(
			({ key }) => key,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should skip an open part without children when it cannot open", () => {
		const expectedResult: string[] = [];

		const result = openWholeParts([owns, none], new Set(["nonCurrent"])).map(
			({ key }) => key,
		);

		expect(result).toEqual(expectedResult);
	});
});

/** Returns Apple's latest wholes when both stack. */
function appleStacks() {
	const { owns, owes } = ownsAndOwes(readLatest);
	if (owns.kind !== "parts" || owes.kind !== "parts") {
		throw new Error("Apple's wholes do not stack");
	}
	return { owns, owes };
}

describe("balanceColumns with an open part", () => {
	it("should keep the band in place when the current assets are open", () => {
		const { owns, owes } = appleStacks();
		const expectedResult = balanceColumns(owns, owes).band;

		const result = balanceColumns(owns, owes, new Set(["current"])).band;

		expect(result).toEqual(expectedResult);
	});

	it("should keep the band in place when the current liabilities are open", () => {
		const { owns, owes } = appleStacks();
		const expectedResult = balanceColumns(owns, owes).band;

		const result = balanceColumns(
			owns,
			owes,
			new Set(["currentLiabilities"]),
		).band;

		expect(result).toEqual(expectedResult);
	});

	it("should keep the band on the working capital when the open current assets hold small rows", () => {
		const expectedResult = {
			top: expect.closeTo(0.2, 9),
			bottom: expect.closeTo(0.25, 9),
		};

		const [owns, owes] = wholesOf({
			Assets: 100,
			CurrentAssets: 25,
			CashAndEquivalents: 1,
			AccountsReceivable: 2,
			Inventory: 3,
			Liabilities: 70,
			CurrentLiabilities: 20,
			Equity: 30,
		});
		const band = balanceColumns(owns, owes, new Set(["current"])).band;
		const result = { top: band?.top, bottom: band?.bottom };

		expect(result).toEqual(expectedResult);
	});
});

describe("columnsNote", () => {
	const write = (value: number) => `$${value}`;

	it("should say that a part is raised and give its amount when the part is small", () => {
		const expectedResult =
			"Small parts draw taller than their value. Amounts without room in the chart: Non-current liabilities $1.";

		const [owns, owes] = wholesOf({
			Assets: 100,
			CurrentAssets: 40,
			Liabilities: 31,
			CurrentLiabilities: 30,
			Equity: 69,
		});
		const result = columnsNote(owns, owes, new Set(), write);

		expect(result).toBe(expectedResult);
	});

	it("should give only the amount when a small current part keeps its height", () => {
		const expectedResult =
			"Amounts without room in the chart: Current liabilities $4.";

		const [owns, owes] = wholesOf({
			Assets: 100,
			CurrentAssets: 40,
			Liabilities: 60,
			CurrentLiabilities: 4,
			Equity: 40,
		});
		const result = columnsNote(owns, owes, new Set(), write);

		expect(result).toBe(expectedResult);
	});

	it("should give the amount of a small row when its part is open", () => {
		const expectedResult = true;

		const [owns, owes] = wholesOf({
			Assets: 100,
			CurrentAssets: 40,
			Inventory: 2,
			Liabilities: 60,
			CurrentLiabilities: 30,
			Equity: 40,
		});
		const result = columnsNote(
			owns,
			owes,
			new Set(["current"]),
			write,
		)?.includes("Inventory $2");

		expect(result).toBe(expectedResult);
	});

	it("should return null when each part has room for its amount", () => {
		const expectedResult = null;

		const [owns, owes] = wholesOf({
			Assets: 100,
			CurrentAssets: 40,
			Liabilities: 60,
			CurrentLiabilities: 30,
			Equity: 40,
		});
		const result = columnsNote(owns, owes, new Set(), write);

		expect(result).toBe(expectedResult);
	});
});

describe("ratioNote", () => {
	it("should give the name, the value, and the formula when a ratio is on", () => {
		const expectedResult =
			"Liabilities to equity 2.00×: Total liabilities ÷ Shareholders’ equity. A faded or hatched part is not in the ratio.";

		const result = ratioNote({ ratio: "liabilitiesToEquity", value: 2 });

		expect(result).toBe(expectedResult);
	});

	it("should return null when no ratio is on", () => {
		const expectedResult = null;

		const result = ratioNote(null);

		expect(result).toBe(expectedResult);
	});
});

describe("flooredHeights", () => {
	it("should raise a height to the floor when the height is below it", () => {
		const expectedResult = 0.08;

		const result = flooredHeights([0.02, 0.98], [0.08, 0.08])?.[0];

		expect(result).toBe(expectedResult);
	});

	it("should keep the sum of the heights when it raises a height", () => {
		const expectedResult = 1;

		const result = (
			flooredHeights([0.02, 0.38, 0.6], [0.08, 0.08, 0.08]) ?? []
		).reduce((sum, height) => sum + height, 0);

		expect(result).toBeCloseTo(expectedResult);
	});

	it("should take more room from the larger height when two heights give room", () => {
		const expectedResult = true;

		const [, middle = 0, large = 0] =
			flooredHeights([0.02, 0.38, 0.6], [0.08, 0.08, 0.08]) ?? [];
		const result = 0.6 - large > 0.38 - middle;

		expect(result).toBe(expectedResult);
	});

	it("should keep the heights when each fits the floor", () => {
		const expectedResult = [0.4, 0.6];

		const result = flooredHeights([0.4, 0.6], [0.08, 0.08]);

		expect(result).toEqual(expectedResult);
	});

	it("should keep a height of zero at zero when another height is raised", () => {
		const expectedResult = 0;

		const result = flooredHeights([0, 0.02, 0.98], [0.08, 0.08, 0.08])?.[0];

		expect(result).toBe(expectedResult);
	});

	it("should return null when the heights lack room for every floor", () => {
		const expectedResult = null;

		const result = flooredHeights([0.01, 0.02, 0.03], [0.08, 0.08, 0.08]);

		expect(result).toBe(expectedResult);
	});
});

describe("rowHeights", () => {
	it("should fall back to the floor of a small name when the rows lack room for a name line each", () => {
		const expectedResult = 0.05;

		const result = rowHeights([0.01, 0.1, 0.1])[0];

		expect(result).toBeCloseTo(expectedResult);
	});

	it("should give a height room for a name line on each of its lines when it holds several lines", () => {
		const expectedResult = 0.16;

		const result = rowHeights([0.08, 0.92], [2, 1])[0];

		expect(result).toBeCloseTo(expectedResult);
	});

	it("should keep the name floor of a single line when a height of several lines falls to small names", () => {
		const expectedResult = 0.08;

		const result = rowHeights([0.25, 0.05], [4, 1])[1];

		expect(result).toBeCloseTo(expectedResult);
	});

	it("should give each height an equal share when the rows lack room for a small name each", () => {
		const expectedResult = true;

		const result = rowHeights([0.01, 0.02, 0.03]).every(
			(height) => Math.abs(height - 0.02) < 1e-12,
		);

		expect(result).toBe(expectedResult);
	});
});

describe("balanceColumns with small parts", () => {
	it("should write the name of every row when a small non-current part opens into two rows", () => {
		const expectedResult = false;

		const [owns, owes] = wholesOf({
			Assets: 206.8,
			CurrentAssets: 125.6,
			Liabilities: 49.5,
			CurrentLiabilities: 32.2,
			LongTermDebt: 7.5,
			Equity: 157.3,
		});
		const layout = balanceColumns(
			owns,
			owes,
			new Set(["nonCurrentLiabilities"]),
		);
		const result = layout.owes.some(({ label }) => label === "none");

		expect(result).toBe(expectedResult);
	});

	it("should write the name of every part in both columns when the current rows hold parts under 8% of the column", () => {
		const expectedResult = false;

		const { owns, owes } = appleStacks();
		const layout = balanceColumns(owns, owes, new Set(["current"]));
		const result = [...layout.owns, ...layout.owes].some(
			({ label }) => label === "none",
		);

		expect(result).toBe(expectedResult);
	});
});
