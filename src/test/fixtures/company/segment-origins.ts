import type {
	CompanyFile,
	SegmentOrigin,
} from "../../../lib/company/companyFile";
import {
	NO_ORIGINS,
	parseCompanyOrigins,
} from "../../../lib/company/parseCompanyFile";
import type { ValueOriginSource } from "../../../lib/company/source";

const FILING = "0000320193-26-000026";
const REVENUE_RULE = "us-gaap/alias/revenue@1";
const INCOME_RULE = "us-gaap/alias/operating-income@1";
const REASON = "The filing reports the amount of each segment.";

/**
 * The origins of the revenue and the operating income of the segment "Americas" in
 * FY2026, for the Apple company file of the gold fixtures. The other values of
 * the file have no origin.
 */
export function appleSegmentOrigins(): readonly SegmentOrigin[] {
	const both = <T>(value: T): readonly T[] => [value, value];
	return parseCompanyOrigins({
		rules: [
			{ rule: REVENUE_RULE, formula: "Revenue as filed", reason: REASON },
			{
				rule: INCOME_RULE,
				formula: "Operating income as filed",
				reason: REASON,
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
		segments: {
			axis: both("business"),
			parent_member: both(null),
			member: both("AmericasSegment"),
			measure: ["revenue", "operating_income"],
			fiscal_year_end: both("2026-09-26"),
			rule: [REVENUE_RULE, INCOME_RULE],
			element: [
				"RevenueFromContractWithCustomerExcludingAssessedTax",
				"OperatingIncomeLoss",
			],
			value: [198_083_000_000, 86_008_000_000],
			period_start: both("2025-09-28"),
			period_end: both("2026-09-26"),
			accession_number: both(FILING),
			dimensions: both([
				{ axis: "BusinessSegments", member: "AmericasSegment" },
				{ axis: "ConsolidationItems", member: "OperatingSegments" },
			]),
		},
	}).segments;
}

/** A {@link ValueOriginSource} fake that serves {@link appleSegmentOrigins} for every company. */
export function appleSegmentOriginSource(): ValueOriginSource {
	const segments = appleSegmentOrigins();
	return { origins: async () => ({ ...NO_ORIGINS, segments }) };
}

/**
 * A {@link ValueOriginSource} fake that knows a filing for every business
 * segment and year of `file`. Each value rests on the one filing of
 * {@link appleSegmentOrigins}.
 */
export function oneFilingOriginSource({
	segments: { fiscalYears, segments },
}: CompanyFile): ValueOriginSource {
	const origins = fiscalYears.flatMap(({ endsOn }) =>
		segments.flatMap(({ member }) =>
			appleSegmentOrigins().map((origin) => ({
				...origin,
				member,
				yearEnd: endsOn,
			})),
		),
	);
	return { origins: async () => ({ ...NO_ORIGINS, segments: origins }) };
}
