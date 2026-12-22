import { minimalCompanyFile } from "./minimal-company-file";

/** One entry of `share_counts.counts` of a company file. */
export interface ShareCountEntry {
	concept: string;
	kind: string | null;
	measure: string;
	place: string;
	member: string | null;
	name: string | null;
	period_starts: (string | null)[] | null;
	period_ends: string[];
	values: number[];
	filed: string[];
}

/** One entry of `share_counts.splits` of a company file. */
export interface ShareSplitEntry {
	filed: string;
	ratio: number;
}

/**
 * Two made-up counts over the two fiscal years of `minimalCompanyFile`: the
 * Class A shares outstanding, and the shares bought back by the company, whose
 * first period has no start.
 */
export function exampleShareCounts(): ShareCountEntry[] {
	return [
		{
			concept: "SharesBoughtBack",
			kind: null,
			measure: "bought_back",
			place: "company",
			member: null,
			name: null,
			period_starts: [null, "2025-01-27"],
			period_ends: ["2025-01-26", "2026-01-25"],
			values: [20, 30],
			filed: ["2025-03-01", "2026-03-01"],
		},
		{
			concept: "SharesOutstanding",
			kind: "common",
			measure: "outstanding",
			place: "class",
			member: "CommonClassA",
			name: "Class A",
			period_starts: null,
			period_ends: ["2025-01-26", "2026-01-25"],
			values: [700, 710],
			filed: ["2025-03-01", "2026-03-01"],
		},
	];
}

/**
 * The made-up company file of `minimalCompanyFile` in schema version 3, with
 * the section `share_counts`. Version 3 requires `parent_member` on each segment.
 */
export function shareCountsCompanyFile(
	counts: ShareCountEntry[] = exampleShareCounts(),
	splits: ShareSplitEntry[] = [],
) {
	const file = minimalCompanyFile();
	const segments = file.segments.segments.map((segment) => ({
		...segment,
		parent_member: null,
	}));
	return {
		...file,
		schema_version: 3,
		segments: { ...file.segments, segments },
		share_counts: { counts, splits },
	};
}
