import type { IndustryTemplate } from "./companyFile";

/**
 * The rows of the three statements for each industry template, from
 * `layouts.json` of schema version 1. `parseStatementLayouts` builds it.
 * `gold/DESIGN.md`, "Statement Layouts", in `arkad` defines the file.
 */
export type StatementLayouts = Readonly<
	Record<IndustryTemplate, StatementLayout>
>;

/** The rows of each statement of one template, top to bottom. */
export interface StatementLayout {
	readonly income: readonly LayoutRow[];
	readonly balance: readonly LayoutRow[];
	readonly cashFlow: readonly LayoutRow[];
}

/** One row of a statement: a line of the company file, or the rest of a total. */
export type LayoutRow = ConceptRow | OtherRow;

/** What every row holds. */
interface RowBase {
	/** The label that the page prints, such as `Net revenue`. */
	readonly label: string;
	/**
	 * The indent. A row on a level above `0` is a part of a total, which can
	 * stand above or below it. The depth does not name that total: in the cash
	 * flow, `NetIncome` has the depth of its total, `OperatingCashFlow`.
	 */
	readonly depth: number;
	/** `1` if the row adds to its total, or `-1` if it reduces it, such as a cost. */
	readonly weight: Weight;
}

/** The sign with which a value enters a sum. */
export type Weight = 1 | -1;

/** A row that shows the values of the line `concept`. */
export interface ConceptRow extends RowBase {
	readonly kind: "concept";
	/** The standard concept, such as `NetInterestIncome`. */
	readonly concept: string;
}

/**
 * A row that shows what the other rows leave of the total `concept`: the total
 * minus the sum of the terms, each times its weight.
 */
export interface OtherRow extends RowBase {
	readonly kind: "other";
	/** The standard concept of the total, such as `OperatingExpenses`. */
	readonly concept: string;
	/** The parts to take out of the total. The list holds at least one. */
	readonly terms: readonly LayoutTerm[];
}

/** One part that an {@link OtherRow} takes out of its total. */
export interface LayoutTerm {
	readonly concept: string;
	readonly weight: Weight;
	/**
	 * `true` for the total that the row starts from, such as `PretaxIncome` in
	 * the other row of `NetIncome`. If the company file has no value for this
	 * term, the other row has no value. Not every {@link OtherRow} has a
	 * start term.
	 */
	readonly start: boolean;
	/** The parts that stand in for the term if it has no value. */
	readonly children: readonly LayoutTerm[];
}
