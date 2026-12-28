import { goldCompanyFiles } from "./gold-company-files";
import { minimalMetrics } from "./minimal-company-file";

/** The parts of a company file that {@link annualOnlyCompanyFile} changes. */
interface FileJson {
	company: Record<string, unknown>;
	financials: { annual: { period_ends: string[] }; quarterly: unknown };
	shares: {
		period_ends: string[];
		shares_outstanding: number[];
		split_factor: number[];
	};
	filings: Record<string, unknown[]> & { form: string[] };
}

/**
 * A made-up company file of a foreign company that files its annual report on
 * `form` and no quarterly report. It takes the amounts of its fiscal years from
 * the gold file of Apple and states them in `currency`. Its shares hold one
 * count per fiscal year end.
 */
export function annualOnlyCompanyFile(
	currency: string,
	form: "20-F" | "40-F" = "20-F",
) {
	const file = structuredClone(goldCompanyFiles.AAPL) as FileJson;
	const { shares, filings } = file;
	const yearEnds = file.financials.annual.period_ends;
	const atYearEnd = <Value>(column: readonly Value[]) =>
		column.filter((_, index) => yearEnds.includes(shares.period_ends[index]));
	const annualReports = <Value>(column: readonly Value[]) =>
		column.filter((_, index) => filings.form[index] === "10-K");
	return {
		...file,
		company: {
			...file.company,
			name: `EXAMPLE ${currency} HOLDING`,
			tickers: [`EX${currency}`],
			currency,
		},
		financials: {
			...file.financials,
			quarterly: {
				period_ends: [],
				lines: {},
				derived: {},
				metrics: minimalMetrics(0),
			},
		},
		shares: {
			period_ends: atYearEnd(shares.period_ends),
			shares_outstanding: atYearEnd(shares.shares_outstanding),
			split_factor: atYearEnd(shares.split_factor),
		},
		filings: {
			...Object.fromEntries(
				Object.entries(filings).map(([key, column]) => [
					key,
					annualReports(column),
				]),
			),
			form: annualReports(filings.form).map(() => form),
		},
	};
}
