import { RAISED_NOTE } from "../../../components/company/periodChart";
import type { FinancialsBlock } from "../../../lib/company/companyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import type { Nullable } from "../../../lib/company/types";
import { SIDE_HUES } from "./balanceSideHues";
import { debtLine } from "./debtLine";

/** Reads the value of a line in one period, or `null` when the period lacks it. */
type LineReader = (line: string) => Nullable<number>;

/** One part of a stack of card 2.3: what it holds, its amount, and its share of the whole. */
export interface StackPart {
	readonly key: string;
	readonly label: string;
	readonly value: number;
	/** The part divided by the whole, from 0 to 1. */
	readonly share: number;
	/** The key of the row of the balance sheet table that the part lights, or `null`. */
	readonly row: Nullable<string>;
	/** The parts that the part opens into, or `[]` when it does not open. */
	readonly children: readonly StackPart[];
	/** The key of the part that holds this part, or `null` for a part of a whole. */
	readonly parent: Nullable<string>;
	/** The place of the part among its siblings, from 0, which sets its shade. */
	readonly shade: number;
	/** Whether we calculate the amount, as a sum or as the rest of a whole. `false` for an amount that one line of the file states. */
	readonly isCalculated: boolean;
}

/**
 * One whole of card 2.3: its parts as one stacked bar, its parts side by side
 * with the reason, or the reason that it draws no bar.
 */
export type Stack =
	| {
			readonly kind: "parts";
			readonly label: string;
			readonly total: number;
			readonly parts: readonly StackPart[];
	  }
	| {
			readonly kind: "sideBySide";
			readonly label: string;
			readonly total: number;
			/** The parts, one of them below zero. */
			readonly parts: readonly StackPart[];
			readonly reason: string;
	  }
	| {
			readonly kind: "none";
			readonly label: string;
			readonly reason: string;
	  };

/** Card 2.3 of the balance sheet: what the company owns, and what it owes with its equity. */
export interface OwnsAndOwes {
	readonly owns: Stack;
	readonly owes: Stack;
	/** The current assets less the current liabilities, or `null` when the file lacks either. */
	readonly workingCapital: Nullable<WorkingCapital>;
	/** The lines of the current assets that the quick and the cash ratio count, as the file holds them. */
	readonly heldLines: ReadonlySet<string>;
	/**
	 * The total liabilities: the line of the file, or its current and
	 * non-current lines added, or `null` when the file holds neither.
	 */
	readonly totalLiabilities: Nullable<number>;
}

/** The gap between the current assets and the current liabilities of card 2.3. */
export interface WorkingCapital {
	/** The current assets less the current liabilities. */
	readonly value: number;
	/** The current assets over the current liabilities, or `null` when the liabilities are not above zero. */
	readonly ratio: Nullable<number>;
}

/**
 * Returns card 2.3 of the balance sheet for one period, split by term like
 * the balance sheet itself. Total assets split into the current and the
 * non-current assets. Liabilities and equity split into the current
 * liabilities, the non-current liabilities, the equity, and the other
 * liabilities and equity, such as noncontrolling interest. A file without
 * the current line keeps its whole in one part. Each last part holds the
 * rest of its whole. A whole stacks only when no part is negative
 * (DESIGN.md §3). With a negative part, such as negative equity, its parts
 * draw side by side, and the reason names the part.
 */
export function ownsAndOwes(read: LineReader): OwnsAndOwes {
	const currentAssets = read("CurrentAssets");
	const owns = stack(
		"What it owns",
		"total assets",
		read("Assets"),
		currentAssets === null
			? []
			: [["current", "Current assets", currentAssets, "CurrentAssets"]],
		currentAssets === null
			? ["assets", "Total assets", "Assets"]
			: ["nonCurrent", "Non-current assets", "NonCurrentAssets"],
		currentAssets === null ? read("Assets") : read("NonCurrentAssets"),
	);
	const liabilities = read("Liabilities");
	const equity = read("Equity");
	const currentLiabilities = read("CurrentLiabilities");
	const nonCurrentLiabilities = read("NonCurrentLiabilities");
	const whole =
		read("LiabilitiesAndEquity") ??
		(liabilities === null || equity === null ? null : liabilities + equity);
	const byTerm: readonly PartSource[] =
		currentLiabilities === null
			? [["liabilities", "Total liabilities", liabilities ?? 0, "Liabilities"]]
			: [
					[
						"currentLiabilities",
						"Current liabilities",
						currentLiabilities,
						"CurrentLiabilities",
					],
					[
						"nonCurrentLiabilities",
						"Non-current liabilities",
						liabilities === null
							? (nonCurrentLiabilities ?? 0)
							: liabilities - currentLiabilities,
						"NonCurrentLiabilities",
						liabilities !== null &&
							liabilities - currentLiabilities !== nonCurrentLiabilities,
					],
				];
	const owes = stack(
		"What it owes, and the equity",
		"total liabilities and equity",
		whole,
		[...byTerm, ["equity", "Shareholders’ equity", equity ?? 0, "Equity"]],
		["otherClaims", "Other liabilities and equity", null],
		null,
	);
	return {
		owns: withChildren(owns, read),
		owes: withChildren(owes, read),
		workingCapital: workingCapitalOf(currentAssets, currentLiabilities),
		totalLiabilities: totalLiabilitiesOf(
			liabilities,
			currentLiabilities,
			nonCurrentLiabilities,
		),
		heldLines: new Set(
			COUNTED_RATIOS.flatMap((ratio) => RATIOS[ratio].numerator).filter(
				(line) => read(line) !== null,
			),
		),
	};
}

/**
 * Returns the total liabilities of the file: its line, or the current and
 * the non-current liabilities added, or `null` when the file holds neither.
 */
function totalLiabilitiesOf(
	liabilities: Nullable<number>,
	currentLiabilities: Nullable<number>,
	nonCurrent: Nullable<number>,
): Nullable<number> {
	if (liabilities !== null) return liabilities;
	return currentLiabilities === null || nonCurrent === null
		? null
		: currentLiabilities + nonCurrent;
}

/** One part that a part of card 2.3 opens into. */
interface OpenedPart {
	readonly key: string;
	readonly label: string;
	/** The lines of the file that the part sums. */
	readonly lines: readonly string[];
}

/** The parts that a part of card 2.3 opens into: its named lines, and the rest. */
interface Opening {
	readonly named: readonly OpenedPart[];
	readonly rest: {
		readonly key: string;
		readonly label: string;
		/** The key of the row of card 2.1 that the rest lights. */
		readonly row: string;
	};
}

function named(key: string, label: string): OpenedPart {
	return { key, label, lines: [key] };
}

/** What each part of card 2.3 opens into. */
const OPENS_INTO: Readonly<Record<string, Opening>> = {
	current: {
		named: [
			named("CashAndEquivalents", "Cash and equivalents"),
			named("ShortTermInvestments", "Short-term investments"),
			named("AccountsReceivable", "Accounts receivable"),
			named("Inventory", "Inventory"),
		],
		rest: {
			key: "otherCurrentAssets",
			label: "All other current assets",
			row: "otherCurrentAssets",
		},
	},
	nonCurrent: {
		named: [
			named("PropertyPlantEquipment", "Property, plant and equipment"),
			{
				key: "goodwillAndIntangibles",
				label: "Goodwill and intangibles",
				lines: ["Goodwill", "IntangibleAssets"],
			},
		],
		rest: {
			key: "otherNonCurrentAssets",
			label: "All other non-current assets",
			row: "otherNonCurrentAssets",
		},
	},
	currentLiabilities: {
		named: [named("AccountsPayable", "Accounts payable")],
		rest: {
			key: "otherCurrentLiabilities",
			label: "All other current liabilities",
			row: "otherCurrentLiabilities",
		},
	},
	nonCurrentLiabilities: {
		named: [named("LongTermDebt", "Long-term debt")],
		rest: {
			key: "otherNonCurrentLiabilities",
			label: "All other non-current liabilities",
			row: "otherNonCurrentLiabilities",
		},
	},
	equity: {
		named: [
			named("RetainedEarnings", "Retained earnings"),
			named(
				"AccumulatedOtherComprehensiveIncome",
				"Accumulated other comprehensive income",
			),
		],
		rest: {
			key: "otherEquity",
			label: "All other equity",
			row: "Equity",
		},
	},
};

/** Gives each part of a stacking whole the parts that it opens into. */
function withChildren(whole: Stack, read: LineReader): Stack {
	if (whole.kind !== "parts") return whole;
	return {
		...whole,
		parts: whole.parts.map((part) => ({
			...part,
			children: childrenOf(part, whole.total, read),
		})),
	};
}

/**
 * Returns the parts that `part` opens into. The last one holds the rest of
 * the part, so the children always add up to the part as the card draws it. It
 * is named "All other …", since it can hold more than the "Other …" row of
 * card 2.1, which has more named rows beside it. Returns `[]` when the file holds none of the named lines, or when
 * a child is below zero, since a part opens only into parts that stack.
 */
export function childrenOf(
	part: StackPart,
	total: number,
	read: LineReader,
): StackPart[] {
	const opening = OPENS_INTO[part.key];
	if (opening === undefined) return [];
	const held = opening.named.flatMap((child) => {
		const value = sumOfLines(child.lines, read);
		return value === null
			? []
			: [
					{
						...child,
						value,
						row: firstHeld(child.lines, read),
						isCalculated:
							child.lines.filter((line) => read(line) !== null).length > 1,
					},
				];
	});
	if (held.length === 0) return [];
	const restValue = held.reduce((left, { value }) => left - value, part.value);
	const sources = [
		...held,
		{ ...opening.rest, value: restValue, isCalculated: true },
	].filter(({ value }) => value !== 0);
	if (sources.some(({ value }) => value < 0)) return [];
	return sources.map(({ key, label, value, row, isCalculated }, shade) => ({
		key,
		label,
		value,
		share: value / total,
		row,
		children: [],
		parent: part.key,
		shade,
		isCalculated,
	}));
}

/**
 * Returns the row of card 2.1 that a sum of `lines` lights: the first line
 * with a value, or the first line when every line is missing.
 */
function firstHeld(lines: readonly string[], read: LineReader): string {
	return lines.find((line) => read(line) !== null) ?? lines[0];
}

/** Returns the sum of `lines`, or `null` when every line is missing. */
function sumOfLines(
	lines: readonly string[],
	read: LineReader,
): Nullable<number> {
	const values = lines.map(read).filter((value) => value !== null);
	return values.length === 0 ? null : values.reduce((a, b) => a + b, 0);
}

/**
 * Returns the open parts after a click on `part`: a child folds its parent
 * back, an open part folds back, and a part with children opens. A click on
 * any other part changes nothing.
 */
export function toggleOpen(
	open: ReadonlySet<string>,
	part: StackPart,
): ReadonlySet<string> {
	if (part.parent !== null) return foldBack(open, part.parent);
	if (open.has(part.key)) return foldBack(open, part.key);
	return part.children.length > 0 ? new Set([...open, part.key]) : open;
}

/** Returns the open parts without `key`. */
export function foldBack(
	open: ReadonlySet<string>,
	key: string,
): ReadonlySet<string> {
	return new Set([...open].filter((one) => one !== key));
}

/** Returns the parts of both wholes that are open, for their chips. */
export function openWholeParts(
	wholes: readonly Stack[],
	open: ReadonlySet<string>,
): StackPart[] {
	return wholes.flatMap((whole) =>
		whole.kind === "parts"
			? whole.parts.filter(
					({ key, children }) => open.has(key) && children.length > 0,
				)
			: [],
	);
}

/** Returns the parts of a column top to bottom, each open part replaced by its children. */
export function openedParts(
	parts: readonly StackPart[],
	open: ReadonlySet<string>,
): StackPart[] {
	return parts.flatMap((part) =>
		open.has(part.key) && part.children.length > 0 ? part.children : [part],
	);
}

/**
 * Returns whether the picture of card 2.3 gives a figure that we calculate.
 * Such a figure is a ratio, the working capital, or a part that is a sum or a
 * rest. Without two stacks, the picture is a table, which states the share of
 * each part. We calculate those shares too.
 */
export function drawsCalculatedValue(
	{ owns, owes, workingCapital }: OwnsAndOwes,
	open: ReadonlySet<string>,
	applied: Nullable<RatioValue>,
): boolean {
	if (applied !== null || workingCapital !== null) return true;
	const drawn = [owns, owes].filter((whole) => whole.kind !== "none");
	if (drawn.length < 2 || drawn.some(({ kind }) => kind === "sideBySide")) {
		return drawn.length > 0;
	}
	return drawn.some(({ parts }) =>
		openedParts(parts, open).some(({ isCalculated }) => isCalculated),
	);
}

/** Returns the working capital and the current ratio, or `null` when either line is missing. */
export function workingCapitalOf(
	currentAssets: Nullable<number>,
	currentLiabilities: Nullable<number>,
): Nullable<WorkingCapital> {
	if (currentAssets === null || currentLiabilities === null) return null;
	return {
		value: currentAssets - currentLiabilities,
		ratio: currentLiabilities > 0 ? currentAssets / currentLiabilities : null,
	};
}

/** A ratio that card 2.3 shows between its columns. */
export type BalanceRatio = "current" | "quick" | "cash" | "liabilitiesToEquity";

/**
 * What a part of card 2.3 is in a ratio: above the line, below it, a row of
 * the open part that the ratio leaves out, or none of these.
 */
export type RatioRole = "numerator" | "denominator" | "leftOut" | "other";

/** The parts of one ratio of card 2.3, and the words that name it. */
interface RatioTerms {
	/** The keys of the parts above the line. */
	readonly numerator: readonly string[];
	/** The key of the part below the line. */
	readonly denominator: string;
	/** The key of the part that must be open for the ratio to apply, or `null`. */
	readonly opens: Nullable<string>;
	readonly name: string;
	readonly formula: string;
	/** One sentence on what the ratio tells. */
	readonly explains: string;
}

/** The ratios of card 2.3, in the order of their chips. */
const RATIOS: Readonly<Record<BalanceRatio, RatioTerms>> = {
	current: {
		numerator: ["current"],
		denominator: "currentLiabilities",
		opens: null,
		name: "Current ratio",
		formula: "Current assets ÷ Current liabilities",
		explains:
			"The current ratio states how many times what the company holds for the coming year covers what it owes within the year.",
	},
	quick: {
		numerator: [
			"CashAndEquivalents",
			"ShortTermInvestments",
			"AccountsReceivable",
		],
		denominator: "currentLiabilities",
		opens: "current",
		name: "Quick ratio",
		formula:
			"(Cash, short-term investments and receivables) ÷ Current liabilities",
		explains:
			"The quick ratio leaves out the inventory and the other current assets, and states how many times what turns into cash soon covers what the company owes within the year.",
	},
	cash: {
		numerator: ["CashAndEquivalents", "ShortTermInvestments"],
		denominator: "currentLiabilities",
		opens: "current",
		name: "Cash ratio",
		formula: "(Cash and short-term investments) ÷ Current liabilities",
		explains:
			"The cash ratio counts the cash and the short-term investments alone, and states how many times they cover what the company owes within the year.",
	},
	liabilitiesToEquity: {
		numerator: ["currentLiabilities", "nonCurrentLiabilities", "liabilities"],
		denominator: "equity",
		opens: null,
		name: "Liabilities to equity",
		formula: "Total liabilities ÷ Shareholders’ equity",
		explains:
			"Liabilities to equity sets what the company owes against the equity of its shareholders. A higher figure means more of the company stands on what it owes.",
	},
};

/** The ratios of card 2.3 that count rows of the current assets. */
const COUNTED_RATIOS = (Object.keys(RATIOS) as BalanceRatio[]).filter(
	(ratio) => RATIOS[ratio].opens === "current",
);

/**
 * Returns what `part` is in `ratio`. An open part passes its role to its
 * children, so the rows of the current assets stay above the line of the
 * current ratio. A ratio that counts some rows of an open part leaves out
 * the other rows of that part.
 */
export function ratioRole(
	part: Pick<StackPart, "key" | "parent">,
	ratio: BalanceRatio,
): RatioRole {
	const { numerator, denominator, opens } = RATIOS[ratio];
	const family = part.parent ?? part.key;
	if (numerator.includes(part.key) || numerator.includes(family))
		return "numerator";
	if (family === denominator) return "denominator";
	return part.parent !== null && part.parent === opens ? "leftOut" : "other";
}

/**
 * Returns whether a part of card 2.3 draws faded. The part under the pointer,
 * `lit`, keeps its color and fades the others. With no part under the
 * pointer, a ratio that is on fades the parts outside it.
 */
export function partFaded(
	part: Pick<StackPart, "key" | "parent">,
	lit: Nullable<string>,
	ratio: Nullable<BalanceRatio>,
): boolean {
	if (lit !== null) return lit !== part.key;
	return ratio !== null && ratioRole(part, ratio) === "other";
}

/**
 * Returns whether a part of card 2.3 draws hatched, as a row that the ratio
 * that is on leaves out. The part under the pointer draws no hatch.
 */
export function partLeftOut(
	part: Pick<StackPart, "key" | "parent">,
	lit: Nullable<string>,
	ratio: Nullable<BalanceRatio>,
): boolean {
	return lit === null && ratio !== null && ratioRole(part, ratio) === "leftOut";
}

/** Writes a ratio with two decimals, such as `1.23`. */
const RATIO = new Intl.NumberFormat("en-US", {
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});

/** Writes a ratio with two decimals and a times sign, such as `1.23×`. */
export function formatRatio(value: number): string {
	return `${RATIO.format(value)}×`;
}

/** One ratio of card 2.3 and its value in the period. */
export interface RatioValue {
	readonly ratio: BalanceRatio;
	readonly value: number;
}

/**
 * Returns the ratios that card 2.3 states for the period, in the order of
 * their chips, or `[]` when the card draws no columns.
 */
export function ratioValues({
	owns,
	owes,
	workingCapital,
	heldLines,
	totalLiabilities,
}: OwnsAndOwes): RatioValue[] {
	if (owns.kind !== "parts" || owes.kind !== "parts") return [];
	return [
		...liquidRatios(owns.parts, owes.parts, workingCapital, heldLines),
		...leverageRatios(owes.parts, totalLiabilities),
	];
}

/**
 * Returns the current, the quick, and the cash ratio, or `[]` when the file
 * has no current ratio. The quick and the cash ratio add the rows of the
 * current assets that they count. A period whose file lacks one of those
 * lines states neither ratio that counts it, since the line then hides in
 * the other current assets. A period whose current assets open into no rows
 * states neither ratio.
 */
function liquidRatios(
	assets: readonly StackPart[],
	liabilities: readonly StackPart[],
	workingCapital: Nullable<WorkingCapital>,
	heldLines: ReadonlySet<string>,
): RatioValue[] {
	const current = workingCapital?.ratio ?? null;
	const currentAssets = assets.find(({ key }) => key === "current");
	const currentLiabilities = liabilities.find(
		({ key }) => key === "currentLiabilities",
	);
	if (current === null || !currentAssets || !currentLiabilities) return [];
	const stated = currentAssets.children.length > 0 ? COUNTED_RATIOS : [];
	const counted = stated.flatMap((ratio) => {
		const { numerator } = RATIOS[ratio];
		const above = currentAssets.children.filter(({ key }) =>
			numerator.includes(key),
		);
		const sum = above.reduce((total, { value }) => total + value, 0);
		return numerator.every((line) => heldLines.has(line))
			? [{ ratio, value: sum / currentLiabilities.value }]
			: [];
	});
	return [{ ratio: "current", value: current }, ...counted];
}

/**
 * Returns liabilities to equity, the total liabilities over the equity, or
 * `[]` when the file holds no total liabilities or the equity is not above
 * zero.
 */
function leverageRatios(
	owes: readonly StackPart[],
	totalLiabilities: Nullable<number>,
): RatioValue[] {
	const { denominator } = RATIOS.liabilitiesToEquity;
	const equity = owes.find(({ key }) => key === denominator)?.value ?? 0;
	return totalLiabilities !== null && equity > 0
		? [{ ratio: "liabilitiesToEquity", value: totalLiabilities / equity }]
		: [];
}

/**
 * Returns the ratio that card 2.3 applies: the ratio that the reader turned
 * on, when the period states it and the part it needs is open. Otherwise
 * `null`. Nothing else turns the ratio off, so it applies again in a period
 * that states it, or when its part opens again.
 */
export function appliedRatio(
	picked: Nullable<BalanceRatio>,
	values: readonly RatioValue[],
	open: ReadonlySet<string>,
): Nullable<RatioValue> {
	const found = values.find(({ ratio }) => ratio === picked);
	if (!found) return null;
	const { opens } = RATIOS[found.ratio];
	return opens === null || open.has(opens) ? found : null;
}

/** What a ratio chip of card 2.3 shows: ready, on, or locked until its part opens. */
export type RatioChipState = "ready" | "on" | "locked";

/** One ratio chip of card 2.3. */
export interface RatioChip {
	readonly ratio: BalanceRatio;
	readonly name: string;
	/** The ratio with two decimals and a times sign. */
	readonly value: string;
	readonly state: RatioChipState;
	readonly formula: string;
	readonly explains: string;
}

/** Returns the ratio chips of card 2.3, one per ratio that the period states. */
export function ratioChips(
	values: readonly RatioValue[],
	applied: Nullable<RatioValue>,
	open: ReadonlySet<string>,
): RatioChip[] {
	return values.map(({ ratio, value }) => {
		const { name, formula, explains, opens } = RATIOS[ratio];
		const locked = opens !== null && !open.has(opens);
		return {
			ratio,
			name,
			value: formatRatio(value),
			state: applied?.ratio === ratio ? "on" : locked ? "locked" : "ready",
			formula,
			explains,
		};
	});
}

/**
 * Returns the hint under the ratio chips of card 2.3 that names the locked
 * chips, or `null` when no chip is locked.
 */
export function lockedHint(chips: readonly RatioChip[]): Nullable<string> {
	const locked = chips.filter(({ state }) => state === "locked");
	if (locked.length === 0) return null;
	const names = locked.map(({ name }) => name).join(" or ");
	return `A press on ${names} opens the current assets.`;
}

/**
 * Returns the ratio and the open parts after a press on `chip`. A press on
 * the chip that is on turns the ratio off. A press on another chip turns its
 * ratio on and opens the part that the ratio needs.
 */
export function pressRatio(
	chip: Pick<RatioChip, "ratio" | "state">,
	open: ReadonlySet<string>,
): {
	readonly ratio: Nullable<BalanceRatio>;
	readonly open: ReadonlySet<string>;
} {
	if (chip.state === "on") return { ratio: null, open };
	const { opens } = RATIOS[chip.ratio];
	return {
		ratio: chip.ratio,
		open: opens === null ? open : new Set([...open, opens]),
	};
}

/** One line of the band label of card 2.3, with its text classes. */
export interface BandLine {
	readonly text: string;
	readonly className: string;
}

/** The text classes of the name and the figure of the band label. */
const NAME = "text-muted-foreground";
const FIGURE = "font-monospace";

/**
 * Returns the lines of the band label of card 2.3: the name of the chip that
 * is on and its figure. With a ratio on, it names the ratio. Otherwise it
 * states the working capital, a negative one with its sign.
 */
export function bandLines(
	workingCapital: WorkingCapital,
	applied: Nullable<RatioValue>,
	format: (value: number) => string,
): BandLine[] {
	if (applied !== null) {
		return [
			{ text: RATIOS[applied.ratio].name, className: NAME },
			{ text: formatRatio(applied.value), className: FIGURE },
		];
	}
	return [
		{ text: WORKING_CAPITAL_NAME, className: NAME },
		{ text: format(workingCapital.value), className: FIGURE },
	];
}

/** The name of the working capital chip and of the band label it sets. */
const WORKING_CAPITAL_NAME = "Working capital";

/** The working capital chip of card 2.3, the first chip, on while no ratio applies. */
export interface WorkingCapitalChip {
	readonly name: string;
	/** The working capital, written by the format of the card. */
	readonly value: string;
	readonly on: boolean;
	readonly formula: string;
	readonly explains: string;
}

/** Returns the working capital chip of card 2.3, on while no ratio applies. */
export function workingCapitalChip(
	workingCapital: WorkingCapital,
	applied: Nullable<RatioValue>,
	format: (value: number) => string,
): WorkingCapitalChip {
	return {
		name: WORKING_CAPITAL_NAME,
		value: format(workingCapital.value),
		on: applied === null,
		formula: "Current assets − Current liabilities",
		explains:
			"Working capital is what the current assets leave once the company pays what it owes within the year. Below zero, the company owes more in the next year than its current assets hold.",
	};
}

/** A whole of card 2.3 whose parts stack. */
export type PartsStack = Extract<Stack, { readonly kind: "parts" }>;

/** One part of a column of card 2.3, placed as shares of the column from its top. */
export interface ColumnBlock {
	readonly part: StackPart;
	/** Where the part starts, from 0 at the top of the column. */
	readonly top: number;
	/** How tall the part is, from 0 to 1 of the column. */
	readonly height: number;
	/** What the part writes: see `BlockLabel`. */
	readonly label: BlockLabel;
}

/**
 * What a part of a column of card 2.3 has room to write: its name and amount,
 * its name, its name in a small type, or nothing.
 */
export type BlockLabel = "full" | "name" | "small" | "none";

/** A part of card 2.3 has room for its name and amount from this share of the column. */
const FULL_LABEL_SHARE = 0.15;

/** A part of card 2.3 has room for one line, its name, from this share of the column. */
const NAME_LABEL_SHARE = 0.08;

/**
 * A part of card 2.3 has room for its name in a small type from this share of
 * the column: 16.2 px of the 18rem column of `BalanceCards.tsx`, which holds
 * one line of 10 px with 2.25 px above it and the 2 px border under it.
 */
const SMALL_LABEL_SHARE = 0.05;

/** Returns what a part of `height` has room to write. */
export function blockLabel(height: number): BlockLabel {
	if (height >= FULL_LABEL_SHARE - ROUNDING_MARGIN) return "full";
	if (height >= NAME_LABEL_SHARE - ROUNDING_MARGIN) return "name";
	return height >= SMALL_LABEL_SHARE - ROUNDING_MARGIN ? "small" : "none";
}

/** The two columns of card 2.3 on one scale, and the band between the current parts. */
export interface BalanceColumnsLayout {
	readonly owns: readonly ColumnBlock[];
	readonly owes: readonly ColumnBlock[];
	/** The span of the working capital band, or `null` when a current part is missing. */
	readonly band: Nullable<WorkingCapitalBand>;
}

/** The span of the working capital band, as shares of the column from its top. */
export interface WorkingCapitalBand {
	readonly top: number;
	readonly bottom: number;
	/** Where the label of the band goes: under it, above it, or inside it when neither has room. */
	readonly label: "below" | "above" | "inside";
	/** Whether the band is too short to show its stripes, so it draws as one rule. */
	readonly thin: boolean;
}

/**
 * Places the parts of both wholes of card 2.3 on the scale of the larger
 * whole, each part in `open` replaced by its children. The band spans from
 * the drawn end of the smaller current part to the drawn end of the larger
 * one, open or not.
 */
export function balanceColumns(
	owns: PartsStack,
	owes: PartsStack,
	open: ReadonlySet<string> = new Set(),
): BalanceColumnsLayout {
	const scale = Math.max(owns.total, owes.total);
	const ownsBlocks = columnBlocks(openedParts(owns.parts, open), scale);
	const owesBlocks = columnBlocks(openedParts(owes.parts, open), scale);
	const currentAssetsEnd = familyEnd(ownsBlocks, "current");
	const currentLiabilitiesEnd = familyEnd(owesBlocks, "currentLiabilities");
	return {
		owns: ownsBlocks,
		owes: owesBlocks,
		band:
			currentAssetsEnd === null || currentLiabilitiesEnd === null
				? null
				: bandBetween(
						Math.min(currentAssetsEnd, currentLiabilitiesEnd),
						Math.max(currentAssetsEnd, currentLiabilitiesEnd),
					),
	};
}

/**
 * Returns what the columns of card 2.3 do not show without their table: that
 * small parts draw taller than their value, and the amount of each part that
 * has no room for it. Returns `null` when the columns show all of it.
 */
export function columnsNote(
	owns: PartsStack,
	owes: PartsStack,
	open: ReadonlySet<string>,
	format: (value: number) => string,
): Nullable<string> {
	const share = rowShare(Math.max(owns.total, owes.total));
	const layout = balanceColumns(owns, owes, open);
	const blocks = [...layout.owns, ...layout.owes].filter(
		({ part }) => part.value > 0,
	);
	const isRaised = blocks.some(
		({ part, height }) => height > share(part) + ROUNDING_MARGIN,
	);
	const amounts = blocks
		.filter(({ label }) => label !== "full")
		.map(({ part }) => `${part.label} ${format(part.value)}`);
	const lines = [
		...(isRaised ? [RAISED_NOTE] : []),
		...(amounts.length > 0
			? [`Amounts without room in the chart: ${amounts.join(", ")}.`]
			: []),
	];
	return lines.length === 0 ? null : lines.join(" ");
}

/** Returns the name, the value, and the formula of the ratio that is on, for the picture of card 2.3, or `null` when none is on. */
export function ratioNote(applied: Nullable<RatioValue>): Nullable<string> {
	if (applied === null) return null;
	const { name, formula } = RATIOS[applied.ratio];
	return `${name} ${formatRatio(applied.value)}: ${formula}. A faded or hatched part is not in the ratio.`;
}

/** Returns where the blocks of a part, or of its children, end in the column, or `null` when the column lacks the part. */
function familyEnd(
	blocks: readonly ColumnBlock[],
	family: string,
): Nullable<number> {
	const ends = blocks
		.filter(({ part }) => part.key === family || part.parent === family)
		.map(({ top, height }) => top + height);
	return ends.length === 0 ? null : Math.max(...ends);
}

/**
 * The share of the column that the band label takes with its gap: three
 * lines of `text-xs`, about 17% of the 18rem column of `BalanceCards.tsx`.
 */
const LABEL_SPAN = 0.2;

/**
 * A band shorter than this share of the column, about 6 px of the 18rem
 * column, shows no stripes between its two rules, so it draws as one rule.
 */
const THIN_BAND = 0.02;

/** Absorbs the rounding of a share, so a gap of exactly 2% counts as 2%. */
const ROUNDING_MARGIN = 1e-9;

/** Returns the band from `top` to `bottom`, with its label where it has room: under, above, or inside. */
function bandBetween(top: number, bottom: number): WorkingCapitalBand {
	const label =
		bottom + LABEL_SPAN <= 1 ? "below" : top >= LABEL_SPAN ? "above" : "inside";
	return {
		top,
		bottom,
		label,
		thin: bottom - top < THIN_BAND - ROUNDING_MARGIN,
	};
}

/** The look of the band: two rules with stripes between, or one rule. */
export interface BandLook {
	readonly className: string;
	readonly style: Readonly<{ top: string; height?: string }>;
}

/**
 * Returns the look of the band: its span with a rule above and below and
 * stripes between, or one rule of 1 px at its middle when it is thin.
 */
export function bandLook(band: WorkingCapitalBand): BandLook {
	if (band.thin) {
		return {
			className: "h-px -translate-y-1/2 bg-foreground",
			style: { top: `${((band.top + band.bottom) / 2) * 100}%` },
		};
	}
	return {
		className: "border-y border-foreground bg-stripe",
		style: {
			top: `${band.top * 100}%`,
			height: `${(band.bottom - band.top) * 100}%`,
		},
	};
}

/** Returns the CSS position of the band label: under the band, above it, or centered inside it. */
export function bandLabelPosition(
	band: WorkingCapitalBand,
): Readonly<{ top: string; transform?: string } | { bottom: string }> {
	if (band.label === "below") {
		return { top: `calc(${band.bottom * 100}% + 0.25rem)` };
	}
	if (band.label === "above") {
		return { bottom: `calc(${(1 - band.top) * 100}% + 0.25rem)` };
	}
	return {
		top: `${((band.top + band.bottom) / 2) * 100}%`,
		transform: "translateY(-50%)",
	};
}

/** The current part of each whole of card 2.3, which the band compares. */
const CURRENT_PARTS: ReadonlySet<string> = new Set([
	"current",
	"currentLiabilities",
]);

/**
 * Stacks `parts` from the top of a column, each as tall as its amount over
 * `scale`, with room for its name. A current part keeps its exact height, so
 * the band states the working capital. The other parts of the whole share
 * their room by `rowHeights`, with room for a name on each of their rows, and
 * the rows of an open part share the room of that part.
 */
function columnBlocks(
	parts: readonly StackPart[],
	scale: number,
): ColumnBlock[] {
	const groups = groupsOf(parts);
	const exact = groups.map(({ rows }) => sumOf(rows.map(rowShare(scale))));
	const free = groups.flatMap(({ key }, index) =>
		CURRENT_PARTS.has(key) ? [] : [index],
	);
	const fitted = rowHeights(
		free.map((index) => exact[index] ?? 0),
		free.map((index) => groups[index]?.rows.length ?? 1),
	);
	const heights = exact.map((height, index) => {
		const at = free.indexOf(index);
		return at === -1 ? height : (fitted[at] ?? 0);
	});
	let top = 0;
	return groups.flatMap(({ rows }, index) => {
		const room = heights[index] ?? 0;
		const own = exact[index] ?? 0;
		const shares = rowHeights(
			rows.map((row) => (own > 0 ? (rowShare(scale)(row) / own) * room : 0)),
		);
		return rows.map((part, at) => {
			const height = shares[at] ?? 0;
			const block = { part, top, height, label: blockLabel(height) };
			top += height;
			return block;
		});
	});
}

/** Returns the share of the column that a row of `scale` takes. */
function rowShare(scale: number) {
	return (row: StackPart) => row.value / scale;
}

/** A part of a whole of card 2.3 and the rows it draws: itself, or its rows when it is open. */
interface PartGroup {
	readonly key: string;
	readonly rows: readonly StackPart[];
}

/** Groups the drawn parts of a column by the part of the whole that holds them. */
function groupsOf(parts: readonly StackPart[]): PartGroup[] {
	const groups: PartGroup[] = [];
	for (const part of parts) {
		const key = part.parent ?? part.key;
		const last = groups.at(-1);
		if (last?.key === key) {
			groups[groups.length - 1] = { key, rows: [...last.rows, part] };
		} else {
			groups.push({ key, rows: [part] });
		}
	}
	return groups;
}

/**
 * Returns `heights` with room for a name on each of the `lines` of each
 * height above zero, one line each by default: the floor of a name line,
 * else the floor of a small name line for the heights of several lines
 * alone, else the floor of a small name line for all, else an equal share of
 * their sum.
 */
export function rowHeights(
	heights: readonly number[],
	lines: readonly number[] = [],
): number[] {
	const floors = (lineFloor: number, singleFloor: number) =>
		heights.map((_, index) => {
			const count = lines[index] ?? 1;
			return count > 1 ? lineFloor * count : singleFloor;
		});
	return (
		flooredHeights(heights, floors(NAME_LABEL_SHARE, NAME_LABEL_SHARE)) ??
		flooredHeights(heights, floors(SMALL_LABEL_SHARE, NAME_LABEL_SHARE)) ??
		flooredHeights(heights, floors(SMALL_LABEL_SHARE, SMALL_LABEL_SHARE)) ??
		equalShares(heights)
	);
}

/**
 * Raises each height above zero to its floor in `floors`. The room comes from
 * the heights above their floors, each in proportion to its excess, so the
 * heights keep their sum. Returns `null` when they lack the room.
 */
export function flooredHeights(
	heights: readonly number[],
	floors: readonly number[],
): Nullable<number[]> {
	const raised = heights.map((height, index) =>
		height > 0 ? Math.max(height, floors[index] ?? 0) : 0,
	);
	const added = sumOf(raised) - sumOf(heights);
	if (added <= ROUNDING_MARGIN) return [...heights];
	const excess = raised.map((height, index) =>
		Math.max(height - (floors[index] ?? 0), 0),
	);
	const spare = sumOf(excess);
	if (spare + ROUNDING_MARGIN < added) return null;
	return raised.map(
		(height, index) => height - ((excess[index] ?? 0) / spare) * added,
	);
}

/** Returns an equal share of the sum of `heights` for each height above zero. */
function equalShares(heights: readonly number[]): number[] {
	const drawn = heights.filter((height) => height > 0).length;
	const length = sumOf(heights);
	return heights.map((height) => (height > 0 ? length / drawn : 0));
}

/** Returns the sum of `values`. */
function sumOf(values: readonly number[]): number {
	return values.reduce((sum, value) => sum + value, 0);
}

/** The hue of each part of card 2.3: the hue of its side, and `chart-5` for the other liabilities and equity. */
export const PART_HUES: Readonly<Record<string, string>> = {
	current: SIDE_HUES.assets,
	nonCurrent: SIDE_HUES.assets,
	assets: SIDE_HUES.assets,
	currentLiabilities: SIDE_HUES.liabilities,
	nonCurrentLiabilities: SIDE_HUES.liabilities,
	liabilities: SIDE_HUES.liabilities,
	equity: SIDE_HUES.equity,
	otherClaims: "--chart-5",
};

/** What sets the color of a part: its key, the part that holds it, and its place. */
type PartShade = Pick<StackPart, "key" | "parent" | "shade">;

/** Each child of a part takes this much less hue than the child before it, in percent. */
const SHADE_STEP = 15;

/**
 * The most hue a part of card 2.3 takes, in percent. Up to 65, the text color
 * holds 4.5:1 on each hue of the card in both themes, so every part writes its
 * label in the text color. `src/index.css.test.ts` checks this.
 */
export const STRONGEST_SHARE = 65;

/** The hue a part other than a current part takes, in percent. */
const OTHER_SHARE = 45;

/**
 * Returns the share of hue in the fill of a part, in percent: 65 for a
 * current part, which the working capital compares, and 45 for the others.
 * The children of a part start at its share and step down by 15 to no less
 * than 20.
 */
function hueShare({ key, parent, shade }: PartShade): number {
	const family = parent ?? key;
	const base =
		family === "current" || family === "currentLiabilities"
			? STRONGEST_SHARE
			: OTHER_SHARE;
	return parent === null ? base : Math.max(base - shade * SHADE_STEP, 20);
}

/**
 * Returns the fill of a part of card 2.3: the hue of its family mixed with
 * the card (see `hueShare`). The children of a part take its hue. A key
 * without a hue takes `chart-5`.
 */
export function partColor(part: PartShade): string {
	const hue = `var(${PART_HUES[part.parent ?? part.key] ?? "--chart-5"})`;
	return `color-mix(in oklab, ${hue} ${hueShare(part)}%, var(--card))`;
}

/** A part before its share: key, label, amount, the row it lights, and whether we calculate the amount. */
type PartSource = readonly [
	string,
	string,
	number,
	Nullable<string>,
	isCalculated?: boolean,
];

/**
 * Builds one whole of card 2.3. `whole` names the total in a reason, such as
 * `total assets`. The `rest` part holds the total minus the named parts. A
 * part below zero, the rest included, puts the parts side by side. A rest that
 * equals `filedRest`, its line of the file, does not count as calculated.
 */
function stack(
	label: string,
	whole: string,
	total: Nullable<number>,
	sources: readonly PartSource[],
	rest: readonly [string, string, Nullable<string>],
	filedRest: Nullable<number>,
): Stack {
	if (total === null) {
		return { kind: "none", label, reason: `The file holds no ${whole}.` };
	}
	if (total <= 0) {
		return {
			kind: "none",
			label,
			reason: `The ${whole} are not above zero, so the card draws no bar.`,
		};
	}
	const named = sources.reduce((sum, [, , value]) => sum + value, 0);
	const restValue = total - named;
	const parts = [
		...sources,
		[rest[0], rest[1], restValue, rest[2], restValue !== filedRest] as const,
	]
		.filter(([, , value]) => value !== 0)
		.map(([key, partLabel, value, row, isCalculated = false], shade) => ({
			key,
			label: partLabel,
			value,
			share: value / total,
			row,
			children: [],
			parent: null,
			shade,
			isCalculated,
		}));
	const negative = parts.find(({ value }) => value < 0);
	if (negative === undefined) return { kind: "parts", label, total, parts };
	return {
		kind: "sideBySide",
		label,
		total,
		parts,
		reason:
			negative.key === rest[0]
				? `The parts add up to more than the ${whole}, so they draw side by side.`
				: `${negative.label} is below zero, so the parts draw side by side.`,
	};
}

/** One row of card 2.4 of the balance sheet: a line and its change in a year. */
export interface YearChange {
	readonly key: string;
	readonly label: string;
	/** The value now minus the value a year before, or `null` when one is missing. */
	readonly change: Nullable<number>;
	/** The key of the row of the balance sheet table that the line lights. */
	readonly row: string;
}

/** The lines of card 2.4 for `block`: each reads one or more lines of the file, summed. */
function changeLines(
	block: FinancialsBlock,
): readonly (readonly [string, string, readonly string[]])[] {
	const debt = debtLine(block);
	return [
		[
			"cash",
			"Cash and investments",
			["CashAndEquivalents", "ShortTermInvestments"],
		],
		["receivables", "Receivables", ["AccountsReceivable"]],
		["property", "Property, plant and equipment", ["PropertyPlantEquipment"]],
		[
			"intangible",
			"Goodwill and intangibles",
			["Goodwill", "IntangibleAssets"],
		],
		["payables", "Accounts payable", ["AccountsPayable"]],
		["debt", debt.name, [debt.line]],
		["equity", "Shareholders’ equity", ["Equity"]],
	];
}

/**
 * Returns the index of the period a year before the period at `index`: the
 * fiscal year before, or the quarter four quarters back. Returns `null` when
 * the file starts later.
 */
export function yearBefore(view: PeriodView, index: number): Nullable<number> {
	const before = index - (view === "annual" ? 1 : 4);
	return before >= 0 ? before : null;
}

/**
 * Returns card 2.4 of the balance sheet: the change of each line from the
 * period a year before to the period at `index`. A line that sums two lines
 * of the file, such as cash and investments, counts a missing one as zero,
 * and is missing only when both are. The rows are `[]` when the file holds
 * no period a year before.
 */
export function changeInAYear(
	block: FinancialsBlock,
	view: PeriodView,
	index: number,
): YearChange[] {
	const before = yearBefore(view, index);
	if (before === null) return [];
	const readAt =
		(at: number): LineReader =>
		(line) =>
			block.line(line)[at] ?? null;
	return changeLines(block).map(([key, label, lines]) => {
		const now = sumOfLines(lines, readAt(index));
		const then = sumOfLines(lines, readAt(before));
		return {
			key,
			label,
			change: now === null || then === null ? null : now - then,
			// The table has no row for the total debt, so the debt names the row of
			// its long-term part, which lights if the table shows it.
			row: key === "debt" ? "LongTermDebt" : firstHeld(lines, readAt(index)),
		};
	});
}
