import type { SideBySideMetric } from "./url";

/** The metrics that the small charts can show, in the order they take the three places. */
const SMALL_CHART_ORDER: readonly SideBySideMetric[] = [
	"operating-margin",
	"net-income",
	"free-cash-flow",
	"revenue",
];

/**
 * The metrics of the three small charts under the main chart (DESIGN.md §9,
 * region 6): the first three of operating margin, net income, free cash flow,
 * and revenue that are not the metric of the main chart.
 *
 * @example smallChartMetrics("net-income") // ["operating-margin", "free-cash-flow", "revenue"]
 */
export function smallChartMetrics(
	mainMetric: SideBySideMetric,
): readonly SideBySideMetric[] {
	return SMALL_CHART_ORDER.filter((metric) => metric !== mainMetric).slice(
		0,
		3,
	);
}
