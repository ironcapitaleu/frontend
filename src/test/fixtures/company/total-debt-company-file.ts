import { goldCompanyFiles } from "./gold-company-files";

interface FileJson {
	company: Record<string, unknown>;
	financials: Record<
		"annual" | "quarterly",
		{ lines: Record<string, (number | null)[]> }
	>;
}

/**
 * A made-up company file of a company that stops reporting the long-term part
 * of its debt, as Coca-Cola does after its fiscal year 2023. It takes its
 * periods and amounts from the gold file of Apple. The latest two values of
 * `LongTermDebt` are missing in both views. The file keeps each value of
 * `LongTermDebtIncludingCurrentMaturities`, which the fiscal years 2015 to
 * 2020 lack.
 */
export function totalDebtCompanyFile() {
	const file = structuredClone(goldCompanyFiles.AAPL) as FileJson;
	for (const { lines } of Object.values(file.financials))
		lines.LongTermDebt.fill(null, -2);
	return {
		...file,
		company: {
			...file.company,
			name: "EXAMPLE DEBT CORP",
			tickers: ["EXDC"],
		},
	};
}
