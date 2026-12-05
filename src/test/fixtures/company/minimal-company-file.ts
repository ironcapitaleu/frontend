/**
 * A made-up company file of schema version 1 with two fiscal years and two
 * quarters, and a fiscal year that ends in January. A test spreads it and
 * changes one field to arrange a case, such as a short column.
 */
export function minimalCompanyFile() {
	return {
		schema_version: 1,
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
				metrics: minimalMetrics(2),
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
			period_of_report: [null],
			fiscal_year: [2026],
			fiscal_period: ["FY"],
		},
	};
}

function minimalMetrics(count: number) {
	const values = Array.from({ length: count }, () => null);
	return {
		gross_margin: values,
		operating_margin: values,
		net_margin: values,
		research_development_share: values,
		free_cash_flow: values,
		free_cash_flow_margin: values,
		shareholder_returns: values,
		cash_and_investments: values,
		revenue_growth: values,
	};
}
