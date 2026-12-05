/**
 * A made-up company file of schema version 2 with two fiscal years and two
 * quarters, and a fiscal year that ends in January. Each annual metric has
 * its own values. A test spreads it and changes one field to arrange a case,
 * such as a short column.
 */
export function minimalCompanyFile() {
	return {
		schema_version: 2,
		as_of: "2026-12-04",
		company: {
			cik: "0000000001",
			name: "EXAMPLE CORP",
			tickers: ["EXMP"],
			currency: "USD",
			fiscal_year_end_month: 1 as number | null,
			sic: null,
		},
		financials: {
			annual: {
				period_ends: ["2025-01-26", "2026-01-25"],
				lines: { Revenue: [100, null] },
				derived: {},
				metrics: {
					gross_margin: values(0.1, 0.11),
					operating_margin: values(0.2, 0.21),
					net_margin: values(0.3, 0.31),
					research_development_share: values(0.4, 0.41),
					free_cash_flow: values(5, 6),
					free_cash_flow_margin: values(0.5, 0.51),
					shareholder_returns: values(7, 8),
					cash_and_investments: values(9, 10),
					revenue_growth: values(null, 0.6),
				},
			},
			quarterly: {
				period_ends: ["2025-10-26", "2026-01-25"],
				lines: { Revenue: [20, 30] },
				derived: { Revenue: [false, true] },
				metrics: minimalMetrics(2),
			},
		},
		shares: {
			period_ends: ["2025-10-26", "2026-01-25"],
			shares_outstanding: [1000, 1010],
			split_factor: [1, 1],
		},
		segments: {
			fiscal_year_ends: ["2025-01-26", "2026-01-25"],
			segments: [
				{
					axis: "business",
					member: "exmp:WidgetsMember",
					name: "Widgets",
					revenue: [60, -5],
					operating_income: [null, 0],
				},
			],
		},
		filings: {
			accession_number: ["0000000001-26-000001"],
			form: ["10-K"],
			filed: ["2026-03-01"],
			period_of_report: [null] as (string | null)[],
			fiscal_year: [2026],
			fiscal_period: ["FY"],
		},
	};
}

/** Types the entries of one column as numbers or `null`. */
function values(...entries: (number | null)[]): (number | null)[] {
	return entries;
}

/** The metrics of `count` periods, each `null`. */
export function minimalMetrics(count: number) {
	const nulls: (number | null)[] = Array.from({ length: count }, () => null);
	return {
		gross_margin: nulls,
		operating_margin: nulls,
		net_margin: nulls,
		research_development_share: nulls,
		free_cash_flow: nulls,
		free_cash_flow_margin: nulls,
		shareholder_returns: nulls,
		cash_and_investments: nulls,
		revenue_growth: nulls,
	};
}
