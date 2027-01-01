import type { CompanyOrigins } from "../../../lib/company/companyFile";
import { parseCompanyOrigins } from "../../../lib/company/parseCompanyFile";

const RULE = "us-gaap/alias/debt-due-in-year-one@1";

/**
 * The origin of the debt that Apple owes in the first year after 26 September 2026, for
 * the Apple company file of the gold fixtures. The other values of the file have
 * no origin.
 */
export function appleDebtOrigins(): CompanyOrigins {
	return parseCompanyOrigins({
		rules: [
			{
				rule: RULE,
				formula: "Debt due in year one as filed",
				reason: "The filing reports the amount of each year.",
			},
		],
		facts: {
			element: [
				"LongTermDebtMaturitiesRepaymentsOfPrincipalInNextTwelveMonths",
			],
			value: [9_991_000_000],
			period_start: [null],
			period_end: ["2026-09-26"],
			accession_number: ["0000320193-26-000026"],
		},
		values: [
			{
				concept: "DebtDueInYearOne",
				block: "annual",
				period_end: "2026-09-26",
				rules: [RULE],
				add: [0],
				subtract: [],
				left_out: [],
			},
		],
	});
}
