import { amountFormat, MISSING } from "@/components/screener/format";
import type { CompanyFile, FiscalPeriod } from "@/lib/company/companyFile";
import type { Nullable, TabKey } from "@/lib/company/types";
import { debtLine } from "@/pages/company/tabs/debtLine";
import {
	ENTRY_NOUN,
	segmentAxes,
	segmentParts,
	segmentWindow,
} from "@/pages/company/tabs/segmentCards";

/**
 * The most fiscal years that the HTML of a tab shows. The table is a sample for a search engine,
 * not the data set, so it leaves the older years to the app.
 */
export const SAMPLE_YEARS = 5;

/** The main figures of one tab over the last fiscal years, ready to print. */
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
 * Returns the main figures of `tab`. A line without a value in these years is left out. Returns
 * `null` for a tab without a table, which is Overview or Filings, and for a company that reports
 * none of the figures.
 */
export function tabFiguresOf(
	file: CompanyFile,
	tab: TabKey,
): TabFigures | null {
	switch (tab) {
		case "financials":
			return annualFigures(
				file,
				"Income statement, balance sheet, and cash flow",
				financialRows(file),
			);
		case "segments":
			return segmentFigures(file);
		case "shareholderReturns":
			return annualFigures(file, "Dividends and buybacks", returnRows(file));
		case "capitalStructure":
			return annualFigures(file, "Debt and equity", capitalRows(file));
		case "overview":
		case "filings":
			return null;
	}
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
	const debt = debtLine(financials.annual);
	return [
		row(debt.name, line(debt.line)),
		row("Total equity", line("Equity")),
		row("Cash and investments", metrics.cashAndInvestments),
	];
}

/** The revenue of the parts on the first axis that the Segments tab shows. */
function segmentFigures(file: CompanyFile): TabFigures | null {
	const history = file.segments;
	const axis = segmentAxes(history).at(0);
	const window = axis && segmentWindow(history, axis);
	if (!axis || !window) {
		return null;
	}
	return figures(
		file,
		`Revenue by ${ENTRY_NOUN[axis].toLowerCase()}`,
		history.fiscalYears.slice(window.from, window.to),
		segmentParts(history, axis, window).map(({ key, name, revenue }) => ({
			key,
			name,
			values: revenue,
		})),
	);
}

function annualFigures(
	file: CompanyFile,
	title: string,
	rows: readonly FiledRow[],
): TabFigures | null {
	return figures(file, title, file.financials.annual.periods, rows);
}

/** Cuts `rows` to the last years, drops the empty ones, and rounds the values. */
function figures(
	{ company }: CompanyFile,
	title: string,
	years: readonly FiscalPeriod[],
	rows: readonly FiledRow[],
): TabFigures | null {
	const amount = amountFormat(company.currency);
	const filled = rows
		.map((filed) => ({ ...filed, values: filed.values.slice(-SAMPLE_YEARS) }))
		.filter(({ values }) => values.some((value) => value !== null));
	return filled.length === 0
		? null
		: {
				title,
				years: years.slice(-SAMPLE_YEARS),
				rows: filled.map((filed) => ({
					...filed,
					values: filed.values.map((value) =>
						value === null ? MISSING : amount(value),
					),
				})),
			};
}

function row(name: string, values: readonly Nullable<number>[]): FiledRow {
	return { key: name, name, values };
}
