import { goldCompanyFiles } from "./gold-company-files";

/** The parts of a company file that {@link bankCompanyFile} changes. */
interface BlockJson {
	lines: Record<string, unknown[]>;
	derived: Record<string, unknown[]>;
	metrics: Record<string, unknown[]>;
}

interface FileJson {
	company: Record<string, unknown>;
	financials: { annual: BlockJson; quarterly: BlockJson };
}

/** The lines that a bank does not report. */
const NOT_REPORTED = [
	"CostOfRevenue",
	"OperatingExpenses",
	"ResearchDevelopment",
	"SellingGeneralAdmin",
	"OperatingIncome",
];

/**
 * A made-up company file of a bank, of schema version 4. It takes its periods
 * and amounts from the gold file of Apple. As gold does for a bank, it leaves
 * the gross margin and the operating margin empty and keeps a value of
 * `GrossProfit`. The file also lacks each line of `missing`,
 * and without `Revenue` its net margin is empty too.
 */
export function bankCompanyFile(missing: readonly string[] = []) {
	const file = structuredClone(goldCompanyFiles.AAPL) as FileJson;
	return {
		...file,
		schema_version: 4,
		company: {
			...file.company,
			name: "EXAMPLE BANK CORP",
			tickers: ["EXBK"],
			template: "bank",
			template_rule: "us-gaap/template/deposits@1",
		},
		financials: {
			annual: bankBlock(file.financials.annual, missing),
			quarterly: bankBlock(file.financials.quarterly, missing),
		},
	};
}

function bankBlock(block: BlockJson, missing: readonly string[]): BlockJson {
	const reported = (columns: Record<string, unknown[]>) =>
		Object.fromEntries(
			Object.entries(columns).filter(
				([line]) => !NOT_REPORTED.includes(line) && !missing.includes(line),
			),
		);
	return {
		...block,
		lines: reported(block.lines),
		derived: reported(block.derived),
		metrics: {
			...block.metrics,
			gross_margin: block.metrics.gross_margin.map(() => null),
			operating_margin: block.metrics.operating_margin.map(() => null),
			net_margin: missing.includes("Revenue")
				? block.metrics.net_margin.map(() => null)
				: block.metrics.net_margin,
		},
	};
}
