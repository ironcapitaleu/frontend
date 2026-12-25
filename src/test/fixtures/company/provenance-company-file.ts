import { minimalCompanyFile, minimalMetrics } from "./minimal-company-file";

const OPERATING = "NetCashProvidedByUsedInOperatingActivities";
const PROPERTY = "PaymentsToAcquirePropertyPlantAndEquipment";
const INTANGIBLES = "PaymentsToAcquireIntangibleAssets";

const TEN_K = "0001640147-26-000008";
const TEN_Q = "0001640147-26-000051";

/** The filed facts as rows: element, value, first day, last day, and filing. */
const FACTS: readonly (readonly [string, number, string, string, string])[] = [
	[OPERATING, 1221942000, "2025-02-01", "2026-01-31", TEN_K],
	[PROPERTY, 101628000, "2025-02-01", "2026-01-31", TEN_K],
	["PaymentsToDevelopSoftware", 0, "2025-02-01", "2026-01-31", TEN_K],
	[INTANGIBLES, 3101000, "2025-02-01", "2026-01-31", TEN_K],
	[OPERATING, 440788000, "2025-02-01", "2025-10-31", TEN_Q],
	[PROPERTY, 85559000, "2025-02-01", "2025-10-31", TEN_Q],
	[INTANGIBLES, 1311000, "2025-02-01", "2025-10-31", TEN_Q],
];

/** The entries of `values`. A test can add an entry with another shape. */
function values() {
	return [
		{
			concept: "CapitalExpenditures",
			block: "annual",
			period_end: "2026-01-31",
			rules: ["us-gaap/total/capital-expenditures@1"],
			add: [1, 2],
			subtract: [] as number[],
			left_out: [{ fact: 3, reason: "not_capital_expenditure" }],
		},
		{
			concept: "CapitalExpenditures",
			block: "quarterly",
			period_end: "2026-01-31",
			rules: [
				"core/period/q4-from-fy@2",
				"us-gaap/total/capital-expenditures@1",
			],
			add: [1, 2],
			subtract: [5],
			left_out: [
				{ fact: 6, reason: "not_capital_expenditure" },
				{ fact: 3, reason: "not_capital_expenditure" },
			],
		},
		{
			concept: "OperatingCashFlow",
			block: "annual",
			period_end: "2026-01-31",
			rules: ["us-gaap/alias/operating-cash-flow@1"],
			add: [0],
			subtract: [],
			left_out: [],
		},
		{
			concept: "OperatingCashFlow",
			block: "quarterly",
			period_end: "2026-01-31",
			rules: [
				"core/period/q4-from-fy@2",
				"us-gaap/alias/operating-cash-flow@1",
			],
			add: [0],
			subtract: [4],
			left_out: [],
		},
	];
}

/**
 * A company file of schema version 4 with the section `provenance`: two fiscal
 * years and two quarters of the cash flow of Snowflake, from the gold release
 * of 2026-12-25. FY2026 and its fourth quarter have an origin. FY2025 and the
 * third quarter have none.
 */
export function provenanceCompanyFile() {
	const file = minimalCompanyFile();
	const annualEnds = ["2025-01-31", "2026-01-31"];
	const quarterEnds = ["2025-10-31", "2026-01-31"];
	return {
		...file,
		schema_version: 4,
		as_of: "2026-12-25",
		company: {
			...file.company,
			cik: "0001640147",
			name: "Snowflake Inc.",
			tickers: ["SNOW"],
			template: "industrial",
		},
		financials: {
			annual: {
				period_ends: annualEnds,
				lines: {
					OperatingCashFlow: [959764000, 1221942000],
					CapitalExpenditures: [75712000, 101628000],
					ShareRepurchases: [1932333000, 873537000],
				},
				derived: {},
				metrics: {
					...minimalMetrics(2),
					free_cash_flow: [884052000, 1120314000],
					shareholder_returns: [1932333000, 873537000],
				},
			},
			quarterly: {
				period_ends: quarterEnds,
				lines: {
					OperatingCashFlow: [137519000, 781154000],
					CapitalExpenditures: [23905000, 16069000],
					ShareRepurchases: [232896000, 150003000],
				},
				derived: {
					OperatingCashFlow: [true, true],
					CapitalExpenditures: [true, true],
					ShareRepurchases: [true, true],
				},
				metrics: {
					...minimalMetrics(2),
					free_cash_flow: [113614000, 765085000],
					shareholder_returns: [232896000, 150003000],
				},
			},
		},
		shares: {
			period_ends: quarterEnds,
			shares_outstanding: [1000, 1010],
			split_factor: [1, 1],
		},
		segments: { fiscal_year_ends: annualEnds, segments: [] },
		filings: {
			accession_number: [TEN_K, TEN_Q],
			form: ["10-K", "10-Q"],
			filed: ["2026-03-20", "2026-12-04"],
			period_of_report: ["2026-01-31", "2026-10-31"],
			fiscal_year: [2026, 2027],
			fiscal_period: ["FY", "Q3"],
		},
		provenance: {
			rules: [
				{
					rule: "core/period/q4-from-fy@2",
					formula: "Full year - first nine months",
					reason: "Companies file no report for the fourth quarter alone.",
				},
				{
					rule: "us-gaap/alias/operating-cash-flow@1",
					formula: "Operating cash flow as filed",
					reason:
						"The filing reports the total, so the value needs no calculation.",
				},
				{
					rule: "us-gaap/total/capital-expenditures@1",
					formula:
						"Payments for property, plant, and equipment + software + equipment to lease to others + mineral rights + other productive assets",
					reason:
						"The filing reports no total, so its lines add up. Purchased intangible assets and crypto assets do not count.",
				},
			],
			facts: {
				element: FACTS.map(([element]) => element),
				value: FACTS.map(([, value]) => value),
				period_start: FACTS.map(([, , start]): string | null => start),
				period_end: FACTS.map(([, , , end]) => end),
				accession_number: FACTS.map(([, , , , filing]) => filing),
			},
			values: values(),
		},
	};
}
