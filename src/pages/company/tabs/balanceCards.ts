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
 * One stack of card 2.3: the whole and its parts, or the reason that it
 * draws no stack.
 */
export type Stack =
	| {
			readonly kind: "parts";
			readonly label: string;
			readonly total: number;
			readonly parts: readonly StackPart[];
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
}

/**
 * Returns card 2.3 of the balance sheet for one period. Total assets split
 * into cash and short-term investments, receivables, property, plant and
 * equipment, goodwill and intangibles, and the other assets. Liabilities and
 * equity split into current liabilities, long-term debt, the other
 * non-current liabilities, and the equity. A missing line counts as zero, and
 * the "other" part holds the rest. A stack draws only when no part is
 * negative (DESIGN.md §3). With a negative part, such as negative equity, it
 * names the part instead.
 */
export function ownsAndOwes(read: LineReader): OwnsAndOwes {
	const zero = (line: string) => read(line) ?? 0;
	const assets = read("Assets");
	const cash = zero("CashAndEquivalents") + zero("ShortTermInvestments");
	const intangible = zero("Goodwill") + zero("IntangibleAssets");
	const owns = stack(
		"What it owns",
		assets,
		[
			["cash", "Cash and short-term investments", cash, "CashAndEquivalents"],
			[
				"receivables",
				"Receivables",
				zero("AccountsReceivable"),
				"AccountsReceivable",
			],
			[
				"property",
				"Property, plant and equipment",
				zero("PropertyPlantEquipment"),
				"PropertyPlantEquipment",
			],
			[
				"intangible",
				"Goodwill and intangibles",
				intangible,
				"goodwillAndIntangibles",
			],
		],
		["otherAssets", "Other assets", null],
	);
	const liabilities = read("Liabilities");
	const equity = read("Equity");
	const whole =
		read("LiabilitiesAndEquity") ??
		(liabilities === null || equity === null ? null : liabilities + equity);
	const current = zero("CurrentLiabilities");
	const debt = zero("LongTermDebt");
	const owes = stack(
		"What it owes, and the equity",
		whole,
		[
			["current", "Current liabilities", current, "CurrentLiabilities"],
			["debt", "Long-term debt", debt, "LongTermDebt"],
			[
				"otherLiabilities",
				"Other non-current liabilities",
				liabilities === null ? 0 : liabilities - current - debt,
				"otherNonCurrentLiabilities",
			],
			["equity", "Shareholders’ equity", equity ?? 0, "Equity"],
		],
		null,
	);
	return { owns, owes };
}

/** A part before its share: key, label, amount, and the row it lights. */
type PartSource = readonly [string, string, number, Nullable<string>];

function stack(
	label: string,
	total: Nullable<number>,
	sources: readonly PartSource[],
	rest: Nullable<readonly [string, string, Nullable<string>]>,
): Stack {
	if (total === null || total <= 0) {
		return {
			kind: "none",
			label,
			reason: `The file holds no total for ${label.toLowerCase()}.`,
		};
	}
	const named = sources.reduce((sum, [, , value]) => sum + value, 0);
	const all: PartSource[] =
		rest === null
			? [...sources]
			: [...sources, [rest[0], rest[1], total - named, rest[2]]];
	const negative = all.find(([, , value]) => value < 0);
	if (negative !== undefined) {
		return {
			kind: "none",
			label,
			reason: `${negative[1]} is below zero, so the parts do not stack.`,
		};
	}
	return {
		kind: "parts",
		label,
		total,
		parts: all
			.filter(([, , value]) => value > 0)
			.map(([key, partLabel, value, row]) => ({
				key,
				label: partLabel,
				value,
				share: value / total,
				row,
			})),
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
