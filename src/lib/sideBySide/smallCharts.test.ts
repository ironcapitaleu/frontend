import { describe, expect, it } from "vitest";

import { smallChartMetrics } from "./smallCharts";
import type { SideBySideMetric } from "./url";

describe("smallChartMetrics", () => {
	it.each<[SideBySideMetric, readonly SideBySideMetric[]]>([
		["revenue", ["operating-margin", "net-income", "free-cash-flow"]],
		["operating-income", ["operating-margin", "net-income", "free-cash-flow"]],
		["net-income", ["operating-margin", "free-cash-flow", "revenue"]],
		[
			"capital-expenditures",
			["operating-margin", "net-income", "free-cash-flow"],
		],
		["free-cash-flow", ["operating-margin", "net-income", "revenue"]],
		["operating-margin", ["net-income", "free-cash-flow", "revenue"]],
	])(
		"should pick the first three metrics of the small-chart order that are not %s when the main chart shows it",
		(mainMetric, expectedResult) => {
			const result = smallChartMetrics(mainMetric);

			expect(result).toEqual(expectedResult);
		},
	);
});
