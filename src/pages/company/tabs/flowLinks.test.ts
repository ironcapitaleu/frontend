import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { jpmorganCompanyFile } from "../../../test/fixtures/company/template-company-files";
import { drawsCalculated, node } from "./flowLinks";
import { revenueSourcesCard } from "./industryFlow";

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

			const result = drawsCalculated({ flow: { nodes } });

			expect(result).toBe(expectedResult);
		},
	);

	it("should say that the flow draws no calculated amount when each line of the bank is filed", () => {
		const bank = parseCompanyFile(jpmorganCompanyFile);
		const content = revenueSourcesCard(bank, "2025-12-31")?.content;

		const expectedResult = false;

		const result = content?.kind === "flow" ? drawsCalculated(content) : null;

		expect(result).toBe(expectedResult);
	});

	it("should say that the flow draws a calculated amount when a note names one", () => {
		const nodes = [PART, node("revenue", "Revenue")];

		const expectedResult = true;

		const result = drawsCalculated({
			flow: { nodes },
			note: "The chart adds the income tax to the net income.",
		});

		expect(result).toBe(expectedResult);
	});
});
