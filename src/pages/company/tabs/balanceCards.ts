import type { FinancialsBlock } from "../../../lib/company/companyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import type { Nullable } from "../../../lib/company/types";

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
	);
	const liabilities = read("Liabilities");
	const equity = read("Equity");
	const currentLiabilities = read("CurrentLiabilities");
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
						liabilities === null ? 0 : liabilities - currentLiabilities,
						"NonCurrentLiabilities",
					],
				];
	const owes = stack(
		"What it owes, and the equity",
		"total liabilities and equity",
		whole,
		[...byTerm, ["equity", "Shareholders’ equity", equity ?? 0, "Equity"]],
		["otherClaims", "Other liabilities and equity", null],
	);
	return {
		owns,
		owes,
		workingCapital: workingCapitalOf(currentAssets, currentLiabilities),
	};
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

/** A part before its share: key, label, amount, and the row it lights. */
type PartSource = readonly [string, string, number, Nullable<string>];

/**
 * Builds one whole of card 2.3. `whole` names the total in a reason, such as
 * `total assets`. The `rest` part holds the total minus the named parts. A
 * part below zero, the rest included, puts the parts side by side.
 */
function stack(
	label: string,
	whole: string,
	total: Nullable<number>,
	sources: readonly PartSource[],
	rest: readonly [string, string, Nullable<string>],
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
	const parts = [
		...sources,
		[rest[0], rest[1], total - named, rest[2]] as const,
	]
		.filter(([, , value]) => value !== 0)
		.map(([key, partLabel, value, row]) => ({
			key,
			label: partLabel,
			value,
			share: value / total,
			row,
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

/** The lines of card 2.4: each reads one or more lines of the file, summed. */
const CHANGE_LINES: readonly (readonly [
	string,
	string,
	readonly string[],
	string,
])[] = [
	[
		"cash",
		"Cash and investments",
		["CashAndEquivalents", "ShortTermInvestments"],
		"CashAndEquivalents",
	],
	["receivables", "Receivables", ["AccountsReceivable"], "AccountsReceivable"],
	[
		"property",
		"Property, plant and equipment",
		["PropertyPlantEquipment"],
		"PropertyPlantEquipment",
	],
	[
		"intangible",
		"Goodwill and intangibles",
		["Goodwill", "IntangibleAssets"],
		"goodwillAndIntangibles",
	],
	["payables", "Accounts payable", ["AccountsPayable"], "AccountsPayable"],
	["debt", "Long-term debt", ["LongTermDebt"], "LongTermDebt"],
	["equity", "Shareholders’ equity", ["Equity"], "Equity"],
];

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
	const valueAt = (lines: readonly string[], at: number) => {
		const values = lines.map((line) => block.line(line)[at] ?? null);
		return values.every((value) => value === null)
			? null
			: values.reduce<number>((sum, value) => sum + (value ?? 0), 0);
	};
	return CHANGE_LINES.map(([key, label, lines, row]) => {
		const now = valueAt(lines, index);
		const then = valueAt(lines, before);
		return {
			key,
			label,
			change: now === null || then === null ? null : now - then,
			row,
		};
	});
}
