import type { FinancialsBlock } from "./companyFile";

/**
 * The subtotals that gold derives when a company files no value for them,
 * with the lines that each one is computed from (`gold/DESIGN.md` in `arkad`,
 * "Derived Subtotals").
 */
const SUBTOTAL_INPUTS: Readonly<Record<string, readonly string[]>> = {
	GrossProfit: ["Revenue", "CostOfRevenue"],
};

/**
 * Returns `true` for each quarter of `block` whose value rests on a derived
 * quarter of one of `concepts`, the lines that a value reads. A metric has no
 * derived flags of its own in the file, so it reads the flags of its lines.
 *
 * The file also flags a derived subtotal, such as the gross profit of a
 * company that files no gross profit. Such a subtotal is not a derived
 * quarter on its own, so it counts only in a quarter where one of its inputs
 * is a derived quarter.
 */
export function derivedQuarters(
	block: FinancialsBlock,
	concepts: readonly string[],
): boolean[] {
	const flags = concepts.map((concept) => quarterFlags(block, concept));
	return block.periods.map((_, index) => flags.some((flag) => flag[index]));
}

function quarterFlags(
	block: FinancialsBlock,
	concept: string,
): readonly boolean[] {
	const own = block.derived(concept);
	const inputs = SUBTOTAL_INPUTS[concept];
	if (inputs === undefined) return own;
	const fromInputs = derivedQuarters(block, inputs);
	return own.map((flag, index) => flag && fromInputs[index]);
}
