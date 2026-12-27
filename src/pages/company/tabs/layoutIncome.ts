import type { FinancialsBlock } from "../../../lib/company/companyFile";
import { derivedQuarters } from "../../../lib/company/derivedQuarters";
import type {
	ConceptRow,
	LayoutRow,
	OtherRow,
} from "../../../lib/company/statementLayouts";
import type { PeriodView } from "../../../lib/company/tabs";
import type { Nullable } from "../../../lib/company/types";
import { type Bridge, Running } from "./cashBridge";
import { type LineReader, roundsToZero } from "./incomeCards";
import { holdsInterestIncome, isRevenueBeforeInterest } from "./industryFlow";

/** A cost between the revenue and the income before tax, and the rows that it adds up. */
export interface CostRow {
	readonly row: ConceptRow;
	readonly parts: readonly ConceptRow[];
	/** The row that holds what the parts leave of the cost, or `null` when the layout has none. */
	readonly rest: Nullable<OtherRow>;
}

/** The amounts of one period that the bridge draws. */
interface LayoutAmounts {
	readonly revenue: number;
	/** Whether the revenue of a bank holds the interest income. The interest expense is then a cost, if the file has it. */
	readonly beforeInterest: boolean;
	/** The costs with a value, below zero when they reduce the income. */
	readonly costs: readonly SignedCost[];
	/** What the costs leave open before tax. */
	readonly openBeforeTax: number;
	/** The income before tax, filed or computed, or `null` when the file lacks it and the income tax. */
	readonly pretax: Nullable<number>;
	readonly incomeTax: Nullable<number>;
	/** What is open after tax. It also holds each amount that the file lacks and no earlier row holds, such as the income tax. */
	readonly openAfterTax: number;
	readonly netIncome: number;
}

/** One cost of the bridge. */
interface SignedCost {
	readonly concept: string;
	readonly label: string;
	/** `-1` when the cost takes its line off the income, else `1`. */
	readonly sign: 1 | -1;
	readonly value: number;
}

/**
 * Returns the income bridge of the period at `index`, or `null` when the file
 * lacks revenue or net income there. `rows` is the income statement of a layout.
 * The bridge runs from the revenue, minus each cost, to the income before tax,
 * minus the income tax, to the net income.
 *
 * - A cost without a value gives way to its parts, such as the benefits and
 *   claims of an insurer that files no total of its costs.
 * - The interest expense of a bank is a cost when the revenue holds the
 *   interest income.
 * - One row holds what the costs leave open before tax, and one what is open
 *   after tax. Each takes a row only when it is not zero.
 * - When the file lacks only the income before tax, it is the net income plus
 *   the income tax, and the note says so. When the file lacks both, the bridge
 *   has no row for either.
 *
 * The key of each row is the key of its row in card 2.1, so the pointer lights
 * it. A row that the table does not show lights nothing.
 */
export function layoutBridge(
	block: FinancialsBlock,
	rows: readonly LayoutRow[],
	view: PeriodView,
	index: number,
): Bridge | null {
	const period = block.periods[index];
	const read = (line: string) => block.line(line)[index] ?? null;
	const amounts = layoutAmounts(rows, read);
	if (period === undefined || amounts === null) return null;
	const { revenue, costs, pretax, incomeTax, netIncome } = amounts;
	const steps = new Running();
	const step = (key: string, label: string, value: number) =>
		steps.step(key, label, "income", value);
	const total = (key: string, label: string, value: number) =>
		steps.total(key, label, "income", value);
	const rest = (key: string, label: string, value: number) =>
		roundsToZero(value, revenue) ? [] : [step(key, label, value)];
	const tax = "IncomeTaxExpense";
	const bars = [
		total(
			"Revenue",
			amounts.beforeInterest ? "Total revenue" : labelOf(rows, "Revenue"),
			revenue,
		),
		...costs.map(({ concept, label, value }) => step(concept, label, value)),
		...rest(
			"otherPretaxIncome",
			restLabel(amounts.openBeforeTax, costs.length > 0),
			amounts.openBeforeTax,
		),
		...(pretax === null
			? []
			: [total("PretaxIncome", labelOf(rows, "PretaxIncome"), pretax)]),
		...(incomeTax === null ? [] : [step(tax, labelOf(rows, tax), -incomeTax)]),
		...rest("otherNetIncome", afterTaxLabel(amounts), amounts.openAfterTax),
		total("NetIncome", labelOf(rows, "NetIncome"), netIncome),
	];
	const reads = [
		"Revenue",
		...costs.map(({ concept }) => concept),
		"PretaxIncome",
		tax,
		"NetIncome",
	];
	return {
		period,
		derived:
			view === "quarterly" && derivedQuarters(block, reads)[index] === true,
		...(pretax !== null &&
			read("PretaxIncome") === null && {
				note: `The company file holds no income before tax for ${period.label}, so the bridge adds the income tax to the net income.`,
			}),
		sections: [{ key: "income", label: null, total: netIncome, rows: bars }],
		closing: [],
		...steps.extent(),
	};
}

/** Returns the amounts of one period along `rows`, or `null` when the file lacks revenue or net income. */
export function layoutAmounts(
	rows: readonly LayoutRow[],
	read: LineReader,
): LayoutAmounts | null {
	const revenue = read("Revenue");
	const netIncome = read("NetIncome");
	if (revenue === null || netIncome === null) return null;
	// Only the layout of a bank holds this row, above the revenue.
	const interest = conceptRow(rows, "OperatingInterestExpense");
	const paid =
		interest !== undefined && isRevenueBeforeInterest(read)
			? [{ row: interest, parts: [], rest: null }]
			: [];
	const costs = filedCosts([...paid, ...costRows(rows)], read);
	const incomeTax = read("IncomeTaxExpense");
	const pretax =
		read("PretaxIncome") ?? (incomeTax === null ? null : netIncome + incomeTax);
	const afterCosts = costs.reduce((sum, { value }) => sum + value, revenue);
	const beforeTax = pretax ?? afterCosts;
	return {
		revenue,
		beforeInterest: interest !== undefined && holdsInterestIncome(read),
		costs,
		openBeforeTax: beforeTax - afterCosts,
		pretax,
		incomeTax,
		openAfterTax: netIncome - beforeTax + (incomeTax ?? 0),
		netIncome,
	};
}

/** Returns the costs of `rows`, each with its parts: the lines one level below the totals, between the revenue and the income before tax. */
export function costRows(rows: readonly LayoutRow[]): CostRow[] {
	const place = (concept: string) =>
		rows.findIndex((row) => row.kind === "concept" && row.concept === concept);
	const between = rows.slice(place("Revenue") + 1, place("PretaxIncome"));
	return between.flatMap((row, at) => {
		if (row.kind !== "concept" || row.depth !== 1) return [];
		const end = between.findIndex(
			({ depth }, index) => index > at && depth <= 1,
		);
		const deeper = between.slice(at + 1, end === -1 ? between.length : end);
		return [
			{
				row,
				parts: deeper.filter((one) => one.kind === "concept"),
				rest: deeper.find((one) => one.kind === "other") ?? null,
			},
		];
	});
}

/** Returns each cost with a value, below zero when it reduces the income. A cost without a value gives way to its parts. */
function filedCosts(costs: readonly CostRow[], read: LineReader): SignedCost[] {
	const signed = (
		{ concept, label, weight }: ConceptRow,
		outer: number,
	): SignedCost[] => {
		const value = read(concept);
		const sign = outer * weight < 0 ? -1 : 1;
		return value === null
			? []
			: [{ concept, label, sign, value: outer * weight * value }];
	};
	return costs.flatMap(({ row, parts }) =>
		read(row.concept) === null
			? parts.flatMap((part) => signed(part, row.weight))
			: signed(row, 1),
	);
}

/** Names what the costs leave open before tax, with the words of card 3.5. */
function restLabel(value: number, hasCosts: boolean): string {
	if (value > 0) return "Other income";
	return hasCosts ? "Other expenses" : "Costs and expenses";
}

/** Names what is open after tax. When the file lacks the income tax and the income before tax, it also holds the costs that the file lacks. */
function afterTaxLabel({ pretax, incomeTax }: LayoutAmounts): string {
	if (incomeTax !== null) return "Other items";
	return pretax === null
		? "Costs, income tax and other items"
		: "Income tax and other items";
}

/** Returns the label that the layout gives to the line `concept`. */
function labelOf(rows: readonly LayoutRow[], concept: string): string {
	return conceptRow(rows, concept)?.label ?? concept;
}

/** Returns the row of the line `concept`, or `undefined` when the layout has none. */
export function conceptRow(
	rows: readonly LayoutRow[],
	concept: string,
): ConceptRow | undefined {
	return rows.find(
		(row): row is ConceptRow =>
			row.kind === "concept" && row.concept === concept,
	);
}
