import { amountFormat, MISSING } from "@/components/screener/format";
import type { CompanyFile, FiscalPeriod } from "@/lib/company/companyFile";
import { COMPANY_TABS, type CompanyTab } from "@/lib/company/tabs";
import type { Nullable, TabKey } from "@/lib/company/types";
import { TOTAL_DEBT } from "@/pages/company/tabs/debtLine";
import {
	type SwitchAxis,
	segmentAxes,
	segmentParts,
	segmentWindow,
} from "@/pages/company/tabs/segmentCards";

/**
 * The maximum number of fiscal years in the HTML of a tab. The table is a sample for a search engine,
 * not the data set, so it leaves the older years to the app.
 */
export const SAMPLE_YEARS = 5;

/**
 * The word that names one entry of an axis in the title of its table. `ENTRY_NOUN` of the app calls a
 * region a segment too, so two tables would share one title.
 */
const AXIS_NOUN: Readonly<Record<SwitchAxis, string>> = {
	business: "segment",
	geographic: "region",
	product: "product",
};

/** One table of the main figures of a tab over the last fiscal years, ready to print. */
export interface TabFigures {
	readonly title: string;
	/** The fiscal years, oldest first, {@link SAMPLE_YEARS} at most. */
	readonly years: readonly FiscalPeriod[];
	readonly rows: readonly FigureRow[];
}

/** One line of the table, with one rounded value per fiscal year, such as `$478.8B`. */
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
 * company that reports none of the figures.
 */
export function tabFiguresOf(
	file: CompanyFile,
	tab: TabKey,
): readonly TabFigures[] {
	switch (tab) {
		case "financials":
			return annualFigures(
				file,
				"Income statement, balance sheet, and cash flow",
				financialRows(file),
			);
		case "segments":
			return segmentAxes(file.segments).flatMap((axis) =>
				segmentFigures(file, axis),
			);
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
	const history = file.segments;
	const window = segmentWindow(history, axis);
	if (window === null) {
		return [];
	}
	const years = history.fiscalYears.slice(window.from, window.to);
	const parts = segmentParts(history, axis, window);
	const table = (title: string, field: "revenue" | "operatingIncome") =>
		figures(
			file,
			`${title} by ${AXIS_NOUN[axis]}`,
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
					years: years.slice(-SAMPLE_YEARS),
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
