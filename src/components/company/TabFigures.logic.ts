import { amountFormat, MISSING } from "@/components/screener/format";
import { AXIS_NOUNS } from "@/lib/company/axisNouns";
import type { CompanyFile, FiscalPeriod } from "@/lib/company/companyFile";
import { type SwitchAxis, segmentAxes } from "@/lib/company/segmentAxes";
import {
	COMPANY_TABS,
	type CompanyTab,
	statementPage,
	type TabPart,
} from "@/lib/company/tabs";
import type { Nullable, StatementKey, TabKey } from "@/lib/company/types";
import { TOTAL_DEBT } from "@/pages/company/tabs/debtLine";
import { dependentCompaniesCard } from "@/pages/company/tabs/dependentCompanies";
import { largeCustomersCard } from "@/pages/company/tabs/largeCustomers";
import {
	partsOf,
	segmentParts,
	segmentWindow,
} from "@/pages/company/tabs/segmentCards";

/**
 * The maximum number of fiscal years in the HTML of a tab. The table is a sample for a search engine,
 * not the data set, so it leaves the older years to the app.
 */
export const SAMPLE_YEARS = 5;

/** The maximum number of dependent companies in the HTML. The app shows every company of the file. */
export const SAMPLE_COMPANIES = 5;

/** One table of the main figures of a tab, ready to print. */
export interface TabFigures {
	readonly title: string;
	/** The muted line under the title. It names the unit. For the large customers, it also says if the last fiscal year has none. */
	readonly caption: string;
	/** The head of the column of the names, such as `Fiscal year`. */
	readonly head: string;
	/** The other columns: the fiscal years, oldest first, {@link SAMPLE_YEARS} at most, or the facts of a company. */
	readonly columns: readonly TableColumn[];
	readonly rows: readonly FigureRow[];
}

/** One column of the table, such as the fiscal year `FY2026`. */
export interface TableColumn {
	readonly key: string;
	readonly label: string;
}

/** One line of the table, with one rounded value per column, such as `$478.8B`. */
export interface FigureRow {
	readonly key: string;
	readonly name: string;
	readonly values: readonly string[];
}

/** One line of the table with the values of the company file. */
interface FiledRow {
	readonly key: string;
	readonly name: string;
	readonly values: readonly Nullable<number>[];
}

/**
 * Returns the tables of the main figures of `tab`. A line without a value in these years is left
 * out, and so is a table without a line. The list is empty for Overview and Filings, and for a
 * company that reports none of the figures. With `part`, Financials gives the lines of that
 * statement alone, and Segments gives the tables of that breakdown alone.
 */
export function tabFiguresOf(
	file: CompanyFile,
	tab: TabKey,
	part?: TabPart,
): readonly TabFigures[] {
	switch (tab) {
		case "financials":
			if (part === "balance") {
				return annualFigures(file, "Balance sheet", balanceRows(file));
			}
			if (part === "cashFlow") {
				return annualFigures(file, "Cash flow statement", cashFlowRows(file));
			}
			return annualFigures(
				file,
				"Income statement, balance sheet, and cash flow",
				financialRows(file),
			);
		case "segments":
			if (part === "geographic" || part === "product") {
				return segmentFigures(file, part);
			}
			return [
				...segmentAxes(file.segments).flatMap((axis) =>
					segmentFigures(file, axis),
				),
				...customerFigures(file),
				...dependentFigures(file),
			];
		case "shareholderReturns":
			return annualFigures(file, "Dividends and buybacks", returnRows(file));
		case "capitalStructure":
			return annualFigures(file, "Debt and equity", capitalRows(file));
		case "overview":
		case "filings":
			return [];
	}
}

/** Returns the tabs whose HTML shows their own figures. Overview and Filings are never among them. */
export function tabsWithFigures(file: CompanyFile): readonly CompanyTab[] {
	return COMPANY_TABS.filter(({ key }) => tabFiguresOf(file, key).length > 0);
}

/** The statements with a page of their own. The income statement is the first one of `/financials`. */
const OWN_PAGES: readonly StatementKey[] = ["balance", "cashFlow"];

/** Returns the pages of the balance sheet and the cash flow whose HTML shows lines of that statement. */
export function statementsWithFigures(
	file: CompanyFile,
): readonly CompanyTab[] {
	return OWN_PAGES.filter(
		(statement) => tabFiguresOf(file, "financials", statement).length > 0,
	).map(statementPage);
}

function financialRows({ financials }: CompanyFile): FiledRow[] {
	const { line, metrics } = financials.annual;
	return [
		row("Revenue", line("Revenue")),
		row("Operating income", line("OperatingIncome")),
		row("Net income", line("NetIncome")),
		row("Total assets", line("Assets")),
		row("Total liabilities", line("Liabilities")),
		row("Operating cash flow", line("OperatingCashFlow")),
		row("Free cash flow", metrics.freeCashFlow),
	];
}

function balanceRows({ financials }: CompanyFile): FiledRow[] {
	const { line, metrics } = financials.annual;
	return [
		row("Total assets", line("Assets")),
		row("Current assets", line("CurrentAssets")),
		row("Cash and investments", metrics.cashAndInvestments),
		row("Total liabilities", line("Liabilities")),
		row("Current liabilities", line("CurrentLiabilities")),
		row("Total equity", line("Equity")),
	];
}

function cashFlowRows({ financials }: CompanyFile): FiledRow[] {
	const { line, metrics } = financials.annual;
	return [
		row("Operating cash flow", line("OperatingCashFlow")),
		row("Investing cash flow", line("InvestingCashFlow")),
		row("Financing cash flow", line("FinancingCashFlow")),
		row("Free cash flow", metrics.freeCashFlow),
	];
}

function returnRows({ financials }: CompanyFile): FiledRow[] {
	const { line } = financials.annual;
	return [
		row("Dividends paid", line("DividendsPaid")),
		row("Share repurchases", line("ShareRepurchases")),
		row("Stock-based compensation", line("ShareBasedCompensation")),
	];
}

function capitalRows({ financials }: CompanyFile): FiledRow[] {
	const { line, metrics } = financials.annual;
	return [
		row(TOTAL_DEBT.name, line(TOTAL_DEBT.line)),
		row("Total equity", line("Equity")),
		row("Cash and investments", metrics.cashAndInvestments),
	];
}

/** The revenue and the operating income of the parts of `axis`, one table each. */
function segmentFigures(
	file: CompanyFile,
	axis: SwitchAxis,
): readonly TabFigures[] {
	const history = partsOf(file.segments, null);
	const window = segmentWindow(history, axis);
	if (window === null) {
		return [];
	}
	const years = history.fiscalYears.slice(window.from, window.to);
	const parts = segmentParts(history, axis, window);
	const table = (title: string, field: "revenue" | "operatingIncome") =>
		figures(
			file,
			`${title} by ${AXIS_NOUNS[axis].toLowerCase()}`,
			years,
			parts.map((part) => ({
				key: part.key,
				name: part.name,
				values: part[field],
			})),
		);
	return [
		...table("Revenue", "revenue"),
		...table("Operating income", "operatingIncome"),
	];
}

/**
 * The large customers of the newest fiscal year alone. `Customer A` can stand for another customer in
 * another year, so a row over several years can mix two of them.
 */
function customerFigures(file: CompanyFile): readonly TabFigures[] {
	const card = largeCustomersCard(file, null);
	return card === null
		? []
		: [
				{
					title: "Large customers",
					caption: ["Share of the total revenue, as filed", card.ended]
						.filter((part) => part !== null)
						.join(" · "),
					head: "Fiscal year",
					columns: [yearColumn(card.year)],
					rows: [...card.rows, ...card.groups].map(({ key, name, share }) => ({
						key,
						name,
						values: [share],
					})),
				},
			];
}

/** The {@link SAMPLE_COMPANIES} largest shares of card 3.7. */
function dependentFigures(file: CompanyFile): readonly TabFigures[] {
	const card = dependentCompaniesCard(file, SAMPLE_COMPANIES);
	return card === null
		? []
		: [
				{
					title: `Companies that rely on ${file.company.filedName}`,
					caption: card.caption,
					head: "Company",
					columns: [
						{ key: "share", label: "Share" },
						{ key: "year", label: "Fiscal year" },
					],
					rows: card.rows.map(({ key, filedName, share, report }) => ({
						key,
						name: filedName,
						values: [share, report],
					})),
				},
			];
}

function yearColumn({ endsOn, label }: FiscalPeriod): TableColumn {
	return { key: endsOn, label };
}

function annualFigures(
	file: CompanyFile,
	title: string,
	rows: readonly FiledRow[],
): readonly TabFigures[] {
	return figures(file, title, file.financials.annual.periods, rows);
}

/**
 * Cuts `rows` to the last years, drops the empty ones, and rounds the values. Returns no table if no
 * row is left.
 */
function figures(
	{ company }: CompanyFile,
	title: string,
	years: readonly FiscalPeriod[],
	rows: readonly FiledRow[],
): readonly TabFigures[] {
	const amount = amountFormat(company.currency);
	const filled = rows
		.map((filed) => ({ ...filed, values: filed.values.slice(-SAMPLE_YEARS) }))
		.filter(({ values }) => values.some((value) => value !== null));
	return filled.length === 0
		? []
		: [
				{
					title,
					caption: `By fiscal year, in ${company.currency}`,
					head: "Fiscal year",
					columns: years.slice(-SAMPLE_YEARS).map(yearColumn),
					rows: filled.map((filed) => ({
						...filed,
						values: filed.values.map((value) =>
							value === null ? MISSING : amount(value),
						),
					})),
				},
			];
}

function row(name: string, values: readonly Nullable<number>[]): FiledRow {
	return { key: name, name, values };
}
