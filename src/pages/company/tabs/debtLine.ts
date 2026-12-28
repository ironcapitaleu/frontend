import type { FinancialsBlock } from "../../../lib/company/companyFile";

/** The debt line that a chart of a block reads, with its name for a reader. */
export interface DebtLine {
	readonly key: string;
	readonly name: string;
	/** The line of the company file. */
	readonly line: string;
}

/** The long-term debt without the part due within a year. */
export const LONG_TERM_PART: DebtLine = {
	key: "longTermDebt",
	name: "Long-term debt",
	line: "LongTermDebt",
};

/** The long-term debt with the part due within a year. */
export const TOTAL_DEBT: DebtLine = {
	key: "totalLongTermDebt",
	name: "Total long-term debt",
	line: "LongTermDebtIncludingCurrentMaturities",
};

/**
 * Returns the debt line for every period of `block`. It is the long-term debt
 * without the part due within a year, unless the total has a value for a later
 * period. Many companies report only the total, or stop reporting the split.
 * A chart reads one line for all its periods, so its values never compare a
 * total with a part.
 */
export function debtLine(block: FinancialsBlock): DebtLine {
	return latestValue(block, TOTAL_DEBT) > latestValue(block, LONG_TERM_PART)
		? TOTAL_DEBT
		: LONG_TERM_PART;
}

/** The index of the latest period with a value of the line, or -1 without one. */
function latestValue(block: FinancialsBlock, { line }: DebtLine): number {
	return block
		.line(line)
		.reduce<number>(
			(latest, value, index) => (value === null ? latest : index),
			-1,
		);
}
