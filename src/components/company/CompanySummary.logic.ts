import { amountFormat } from "@/components/screener/format";
import type { CompanyFile, FiscalPeriod } from "@/lib/company/companyFile";
import type { Nullable } from "@/lib/company/types";
import { formatInUnit } from "./format";

/** One key figure as the summary prints it, such as `Revenue` and `$416.2B`. */
export interface KeyFigure {
	readonly name: string;
	readonly value: string;
}

/** The key figures of the last fiscal year of a company. */
export interface LastYear {
	readonly period: FiscalPeriod;
	readonly figures: readonly KeyFigure[];
}

/**
 * Returns the revenue, the net income, the net margin, and the free cash flow of the last fiscal
 * year. A figure without a value is left out. Returns `null` if the file holds no fiscal year, or
 * if the last one has none of these figures.
 */
export function lastYearOf({
	company,
	financials,
}: CompanyFile): LastYear | null {
	const { periods, metrics, line } = financials.annual;
	const last = periods.length - 1;
	const amount = amountFormat(company.currency);
	const figures = [
		keyFigure("Revenue", line("Revenue")[last], amount),
		keyFigure("Net income", line("NetIncome")[last], amount),
		keyFigure("Net margin", metrics.netMargin[last], (value) =>
			formatInUnit(value, "percent"),
		),
		keyFigure("Free cash flow", metrics.freeCashFlow[last], amount),
	].filter((figure) => figure !== null);
	return figures.length === 0 ? null : { period: periods[last], figures };
}

function keyFigure(
	name: string,
	value: Nullable<number> | undefined,
	format: (value: number) => string,
): KeyFigure | null {
	return value === null || value === undefined
		? null
		: { name, value: format(value) };
}
