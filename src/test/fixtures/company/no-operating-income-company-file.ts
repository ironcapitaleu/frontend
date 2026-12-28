import { goldCompanyFiles } from "./gold-company-files";

interface FileJson {
	company: Record<string, unknown>;
	financials: Record<
		"annual" | "quarterly",
		{
			lines: Record<string, (number | null)[]>;
			metrics: Record<string, (number | null)[]>;
		}
	>;
}

/** The annual report that the made-up file names as the proof. */
export const PROOF = "0000320193-26-000026";

/**
 * A made-up company file of a company that reports no operating income, as
 * Exxon Mobil does. It takes its periods and amounts from the gold file of
 * Apple, without the operating income and its margin.
 */
export function noOperatingIncomeCompanyFile() {
	const file = structuredClone(goldCompanyFiles.AAPL) as FileJson;
	for (const { lines, metrics } of Object.values(file.financials)) {
		delete lines.OperatingIncome;
		metrics.operating_margin.fill(null);
	}
	return {
		...file,
		company: {
			...file.company,
			name: "EXAMPLE OIL CORP",
			tickers: ["EXOC"],
		},
		not_reported: [{ concept: "OperatingIncome", accession_number: PROOF }],
	};
}
