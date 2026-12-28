import { describe, expect, it } from "vitest";

import { drawsCalculated, node } from "./flowLinks";

/** A part of the revenue, such as a segment. */
const PART = { key: "aapl:AmericasMember", name: "Americas", color: "red" };

describe("drawsCalculated", () => {
	it.each([
		["ends at the revenue", [], false],
		["has a node between", [node("grossProfit", "Gross profit")], true],
		[
			"has a node for the unassigned revenue",
			[node("balance", "Unassigned revenue")],
			true,
		],
	])(
		"should say whether the flow draws a calculated amount when it %s",
		(_, others, isCalculated) => {
			const nodes = [PART, node("revenue", "Revenue"), ...others];

			const expectedResult = isCalculated;

			const result = drawsCalculated({ nodes });

			expect(result).toBe(expectedResult);
		},
	);
});
