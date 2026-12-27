import type { CompanyOrigins } from "../../../lib/company/companyFile";
import { parseCompanyOrigins } from "../../../lib/company/parseCompanyFile";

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
