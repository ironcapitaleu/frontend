import type { CompanyOrigins } from "../../../lib/company/companyFile";
import {
	NO_ORIGINS,
	parseCompanyOrigins,
} from "../../../lib/company/parseCompanyFile";
import type { IsoDate } from "../../../lib/company/types";

const RULE = "us-gaap/alias/shares-outstanding@1";

/**
 * The origins of two totals of the Apple company file of the gold fixtures: the
 * one of 27 June 2020, before a 4-for-1 split, and the one of 26 September 2026.
 */
export function appleShareOrigins(): CompanyOrigins {
	return parseCompanyOrigins({
		rules: [
			{
				rule: RULE,
				formula: "Common shares outstanding as filed times the later splits",
				reason: "The filing reports the total.",
			},
		],
		facts: {
			element: [],
			value: [],
			period_start: [],
			period_end: [],
			accession_number: [],
		},
		values: [],
		shares: {
			period_end: ["2020-06-27", "2026-09-26"],
			member: [null, null],
			rule: [RULE, RULE],
			element: ["CommonStockSharesOutstanding", "CommonStockSharesOutstanding"],
			value: [4_283_939_000, 14_532_259_000],
			later_splits: [4, 1],
			accession_number: ["0000320193-20-000062", "0000320193-26-000026"],
			dimensions: [[], []],
		},
	});
}

/** The origin of the latest count of "Class A" in the file of `classesOnlyCompanyFile`. */
export function classAShareOrigins(): CompanyOrigins {
	return {
		...NO_ORIGINS,
		shareCounts: [
			{
				concept: "SharesOutstanding",
				place: "class",
				member: "Class A",
				fact: {
					element: "CommonStockSharesOutstanding",
					startsOn: null,
					endsOn: "2025-09-30" as IsoDate,
					accessionNumber: "0000000000-25-000001",
					dimensions: [{ axis: "StatementClassOfStock", member: "Class A" }],
				},
			},
		],
	};
}
