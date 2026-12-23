import { formatInUnit } from "../../../components/company/format";
import type {
	CompanyFile,
	FinancialMetrics,
	FinancialsBlock,
	FiscalPeriod,
} from "../../../lib/company/companyFile";
import { derivedQuarters } from "../../../lib/company/derivedQuarters";
import type { PeriodView } from "../../../lib/company/tabs";
import type { Nullable } from "../../../lib/company/types";
import { amountFormat, periodSpan } from "./chartSeries";

/** A statement of the Financials tab. */
export type StatementKey = "income" | "balance" | "cashFlow";

/** The statements in the order of the statement switch (DESIGN.md §8 "Financials"). */
export const STATEMENTS: readonly {
	readonly key: StatementKey;
	readonly label: string;
	/** The card titles name the statement in title case, such as `Income Statement`. */
	readonly title: string;
}[] = [
	{ key: "income", label: "Income statement", title: "Income Statement" },
	{ key: "balance", label: "Balance sheet", title: "Balance Sheet" },
	{ key: "cashFlow", label: "Cash flow", title: "Cash Flow" },
];

/**
 * What a row holds: an amount in the currency of the file, an amount per
 * share, or a ratio that reads as a percent.
 */
export type RowUnit = "amount" | "perShare" | "percent";

/** One row of a statement: a line of the file, or a metric that gold computes. */
type RowSource = {
	readonly key: string;
	readonly label: string;
	readonly unit: RowUnit;
	/** `true` for a margin, which sits muted and indented under the line it divides. */
	readonly margin?: boolean;
} & (
	| { readonly line: string }
	| {
			readonly metric: keyof FinancialMetrics;
			/** The lines whose derived quarters make a value of the metric derived. */
			readonly reads: readonly string[];
	  }
);

function line(key: string, label: string, unit: RowUnit = "amount"): RowSource {
	return { key, label, unit, line: key };
}

function margin(
	key: string,
	label: string,
	metric: keyof FinancialMetrics,
	reads: readonly string[],
): RowSource {
	return { key, label, unit: "percent", margin: true, metric, reads };
}

const FREE_CASH_FLOW: RowSource = {
	key: "freeCashFlow",
	label: "Free cash flow",
	unit: "amount",
	metric: "freeCashFlow",
	reads: ["OperatingCashFlow", "CapitalExpenditures"],
};

/** The rows of each statement in the CSV file, top to bottom, one per line or metric. */
const ROWS: Readonly<Record<StatementKey, readonly RowSource[]>> = {
	income: [
		line("Revenue", "Revenue"),
		line("CostOfRevenue", "Cost of revenue"),
		line("GrossProfit", "Gross profit"),
		margin("grossMargin", "Gross margin", "grossMargin", [
			"GrossProfit",
			"Revenue",
		]),
		line("ResearchDevelopment", "Research and development"),
		line("SellingGeneralAdmin", "Selling, general and administrative"),
		line("OperatingIncome", "Operating income"),
		margin("operatingMargin", "Operating margin", "operatingMargin", [
			"OperatingIncome",
			"Revenue",
		]),
		line("PretaxIncome", "Income before tax"),
		line("IncomeTaxExpense", "Income tax"),
		line("NetIncome", "Net income"),
		margin("netMargin", "Net margin", "netMargin", ["NetIncome", "Revenue"]),
		line("EarningsPerShareBasic", "Basic EPS, split-adjusted", "perShare"),
		line("EarningsPerShareDiluted", "Diluted EPS, split-adjusted", "perShare"),
	],
	balance: [
		line("CashAndEquivalents", "Cash and equivalents"),
		line("ShortTermInvestments", "Short-term investments"),
		line("AccountsReceivable", "Accounts receivable"),
		line("Inventory", "Inventory"),
		line("CurrentAssets", "Current assets"),
		line("PropertyPlantEquipment", "Property, plant and equipment"),
		line("Goodwill", "Goodwill"),
		line("IntangibleAssets", "Intangible assets"),
		line("NonCurrentAssets", "Non-current assets"),
		line("Assets", "Total assets"),
		line("AccountsPayable", "Accounts payable"),
		line("CurrentLiabilities", "Current liabilities"),
		line("LongTermDebt", "Long-term debt"),
		line("NonCurrentLiabilities", "Non-current liabilities"),
		line("Liabilities", "Total liabilities"),
		line("RetainedEarnings", "Retained earnings"),
		line("Equity", "Total equity"),
		line("LiabilitiesAndEquity", "Total liabilities and equity"),
	],
	cashFlow: [
		line("NetIncome", "Net income"),
		line("DepreciationAmortization", "Depreciation and amortization"),
		line("ShareBasedCompensation", "Share-based compensation"),
		line("OperatingCashFlow", "Operating cash flow"),
		line("CapitalExpenditures", "Capital expenditures"),
		FREE_CASH_FLOW,
		line("InvestingCashFlow", "Investing cash flow"),
		line("ShareRepurchases", "Share repurchases"),
		line("DividendsPaid", "Dividends paid"),
		line("FinancingCashFlow", "Financing cash flow"),
		line("ExchangeRateEffect", "Exchange rate effect"),
		line("NetChangeInCash", "Net change in cash"),
	],
};

/** The margins that gold leaves empty for a bank. */
const NOT_FOR_BANKS: readonly string[] = ["grossMargin", "operatingMargin"];

/** The rows of the income statement of a bank, with the pretax margin under the income before tax. */
const BANK_INCOME_ROWS: readonly RowSource[] = ROWS.income
	.filter(({ key }) => !NOT_FOR_BANKS.includes(key))
	.flatMap((row) =>
		row.key === "PretaxIncome"
			? [
					row,
					margin("pretaxMargin", "Pretax margin", "pretaxMargin", [
						"PretaxIncome",
						"Revenue",
					]),
				]
			: [row],
	);

/** One value of a row in one period. */
export interface StatementCell {
	/** The value, or `null` for a missing value. */
	readonly value: Nullable<number>;
	/** `true` when the value rests on a derived quarter. */
	readonly derived: boolean;
}

/** One row of the statement table, with one cell per period of the table. */
export interface StatementRow {
	readonly key: string;
	readonly label: string;
	readonly unit: RowUnit;
	readonly margin: boolean;
	readonly cells: readonly StatementCell[];
}

/** The table of one statement in one view: the periods newest first, and the rows. */
export interface StatementTable {
	readonly periods: readonly FiscalPeriod[];
	readonly rows: readonly StatementRow[];
	/** Names the periods, such as `Q2 FY2014 to Q4 FY2026 · newest first`, or `""` with no period. */
	readonly caption: string;
	/** `true` when a cell of the table rests on a derived quarter. */
	readonly hasDerived: boolean;
}

/**
 * Returns the table of `statement` in `view`: every period of the file,
 * newest first, and the rows of `ROWS`, or of `BANK_INCOME_ROWS` for the income
 * statement of a bank. "Download all periods (CSV)" saves it. A row with no
 * value in any period is left out, so the table shows only what the file
 * holds. A quarterly value is derived where a line that it reads is a
 * derived quarter. An annual value is never derived.
 */
export function statementTable(
	file: CompanyFile,
	statement: StatementKey,
	view: PeriodView,
): StatementTable {
	const block = file.financials[view];
	const newestFirst = block.periods.map((_, index) => index).reverse();
	const sources =
		statement === "income" && file.company.template === "bank"
			? BANK_INCOME_ROWS
			: ROWS[statement];
	const rows = sources
		.map((source) => toRow(block, source, view, newestFirst))
		.filter((row) => row.cells.some((cell) => cell.value !== null));
	const span = periodSpan(block.periods);
	return {
		periods: newestFirst.map((index) => block.periods[index]),
		rows,
		caption: span === "" ? "" : `${span} · newest first`,
		hasDerived: rows.some((row) => row.cells.some((cell) => cell.derived)),
	};
}

function toRow(
	block: FinancialsBlock,
	source: RowSource,
	view: PeriodView,
	order: readonly number[],
): StatementRow {
	const values =
		"line" in source ? block.line(source.line) : block.metrics[source.metric];
	const reads = "line" in source ? [source.line] : source.reads;
	const derived = view === "quarterly" ? derivedQuarters(block, reads) : [];
	return {
		key: source.key,
		label: source.label,
		unit: source.unit,
		margin: source.margin === true,
		cells: order.map((index) => {
			const value = values[index] ?? null;
			return { value, derived: value !== null && derived[index] === true };
		}),
	};
}

/**
 * Returns the writer of a cell in `currency`, the ISO code of the filing
 * currency. An amount takes the short form with the symbol, such as
 * `$114.5B`. An amount per share takes two decimals, such as `$2.02`. A ratio
 * reads as a percent, such as `47.9%`. A negative value takes a true minus.
 */
export function cellFormat(
	currency: string,
): (unit: RowUnit, value: number) => string {
	const amount = amountFormat(currency);
	const perShare = new Intl.NumberFormat("en-US", {
		style: "currency",
		currency,
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	});
	return (unit, value) => {
		if (unit === "amount") return amount(value);
		if (unit === "percent") return formatInUnit(value, "percent");
		return perShare.format(value).replace("-", "−");
	};
}
