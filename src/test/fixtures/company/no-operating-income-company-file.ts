import { notReportedCompanyFile } from "./not-reported-company-file";

/**
 * A made-up company file of a company that reports no operating income, as
 * Exxon Mobil does. It takes its periods and amounts from the gold file of
 * Apple, without the operating income and its margin.
 */
export function noOperatingIncomeCompanyFile() {
	const file = notReportedCompanyFile(["OperatingIncome"]);
	for (const { metrics } of Object.values(file.financials)) {
		metrics.operating_margin.fill(null);
	}
	return {
		...file,
		company: {
			...file.company,
			name: "EXAMPLE OIL CORP",
			tickers: ["EXOC"],
		},
	};
}
