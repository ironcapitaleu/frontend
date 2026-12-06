import type { PeriodView } from "../../../lib/company/tabs";
import type { RowUnit, StatementKey, StatementTable } from "./statementTable";

/** The name of each statement in a CSV file name. */
const FILE_STATEMENTS: Readonly<Record<StatementKey, string>> = {
	income: "income",
	balance: "balance",
	cashFlow: "cash-flow",
};

/**
 * Returns the name of the CSV file of a statement, such as
 * `AAPL-income-quarterly.csv`.
 */
export function statementCsvName(
	ticker: string,
	statement: StatementKey,
	view: PeriodView,
): string {
	return `${ticker}-${FILE_STATEMENTS[statement]}-${view}.csv`;
}

/**
 * Returns `table` as CSV, with the rows and the periods of the page, newest
 * first. A `Unit` column names the unit of each row, such as `USD`,
 * `USD per share`, or `percent`. An amount is the full value as filed, with
 * a plain minus and no separators, so a spreadsheet reads it as a number. A
 * ratio is a percent, so `0.479` is `47.9`. A missing value is an empty cell.
 * Lines end with CRLF (RFC 4180).
 */
export function statementCsv(table: StatementTable, currency: string): string {
	const header = ["Line", "Unit", ...table.periods.map(({ label }) => label)];
	const rows = table.rows.map((row) => [
		row.label,
		unitName(row.unit, currency),
		...row.cells.map(({ value }) =>
			value === null ? "" : csvNumber(row.unit, value),
		),
	]);
	return [header, ...rows]
		.map((row) => row.map(csvField).join(","))
		.join("\r\n")
		.concat("\r\n");
}

function unitName(unit: RowUnit, currency: string): string {
	if (unit === "percent") return "percent";
	return unit === "perShare" ? `${currency} per share` : currency;
}

function csvNumber(unit: RowUnit, value: number): string {
	// Rounds away the float error of `value * 100`, such as 47.900000000000006.
	return String(
		unit === "percent" ? Number((value * 100).toPrecision(12)) : value,
	);
}

/** Quotes a field that holds a comma, a quote, or a line break (RFC 4180). */
function csvField(field: string): string {
	return /[",\r\n]/.test(field) ? `"${field.replaceAll('"', '""')}"` : field;
}
