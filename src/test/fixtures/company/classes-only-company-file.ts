import { minimalMetrics } from "./minimal-company-file";
import {
	type ShareSplitEntry,
	shareCountsCompanyFile,
} from "./share-counts-company-file";

/** The quarter ends of the file, each filed in the month after it. */
const QUARTER_ENDS = ["2024-12-31", "2025-03-31", "2025-06-30", "2025-09-30"];
const FILED = ["2025-01-31", "2025-04-30", "2025-07-31", "2025-10-31"];

/** The shares of a class at each quarter end. `null` is a date with no count. */
export type ClassCounts = readonly (number | null)[];

/** Made-up counts of a small Class A and a large Class B. */
export const twoClasses: Readonly<Record<string, ClassCounts>> = {
	"Class A": [560, 550, 540, 520],
	"Class B": [1300, 1320, 1340, 1380],
};

/**
 * A made-up company file with four quarter ends and one count of common shares
 * per entry of `classes`. `totals` holds the total of the company at the first
 * quarter ends, and is empty when the company files classes only.
 */
export function classesOnlyCompanyFile(
	classes: Readonly<Record<string, ClassCounts>> = twoClasses,
	totals: readonly number[] = [],
	splits: ShareSplitEntry[] = [],
) {
	const counts = Object.entries(classes).map(([name, values]) => {
		const known = QUARTER_ENDS.map((_, index) => index).filter(
			(index) => values[index] != null,
		);
		return {
			concept: "SharesOutstanding",
			kind: "common",
			measure: "outstanding",
			place: "class",
			member: name,
			name,
			period_starts: null,
			period_ends: known.map((index) => QUARTER_ENDS[index]),
			values: known.map((index) => values[index] ?? 0),
			filed: known.map((index) => FILED[index]),
		};
	});
	const file = shareCountsCompanyFile(counts, splits);
	file.company.fiscal_year_end_month = 12;
	file.financials.annual = {
		period_ends: ["2023-12-31", "2024-12-31"],
		lines: { Revenue: [null, null] } as never,
		derived: { Revenue: [false, false] },
		metrics: minimalMetrics(2),
	};
	file.financials.quarterly = {
		period_ends: QUARTER_ENDS,
		lines: { Revenue: QUARTER_ENDS.map(() => null) } as never,
		derived: { Revenue: QUARTER_ENDS.map(() => false) },
		metrics: minimalMetrics(QUARTER_ENDS.length),
	};
	file.shares = {
		period_ends: QUARTER_ENDS.slice(0, totals.length),
		shares_outstanding: [...totals],
		split_factor: totals.map(() => 1),
	};
	return file;
}
