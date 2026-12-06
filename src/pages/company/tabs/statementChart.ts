import type { ChartSeriesProps } from "../../../components/company/ChartCard";
import type { CompanyFile } from "../../../lib/company/companyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import {
	amountFormat,
	lineSeries,
	periodSpan,
	type SeriesSource,
	toChartPeriod,
	toChartSeries,
	windowStart,
} from "./chartSeries";
import type { StatementKey } from "./statementTable";

/** The three series of each statement, as DESIGN.md §8 "Financials" names them. */
const SERIES: Readonly<Record<StatementKey, readonly SeriesSource[]>> = {
	income: [
		lineSeries("revenue", "Revenue", "Revenue"),
		lineSeries("operatingIncome", "Operating income", "OperatingIncome"),
		lineSeries("netIncome", "Net income", "NetIncome"),
	],
	balance: [
		lineSeries("assets", "Total assets", "Assets"),
		lineSeries("liabilities", "Total liabilities", "Liabilities"),
		lineSeries("equity", "Total equity", "Equity"),
	],
	cashFlow: [
		lineSeries("operatingCashFlow", "Operating cash flow", "OperatingCashFlow"),
		lineSeries("investingCashFlow", "Investing cash flow", "InvestingCashFlow"),
		lineSeries("financingCashFlow", "Financing cash flow", "FinancingCashFlow"),
	],
};

/** Card 2.2, ready to draw. */
export interface StatementChart {
	/** Names the periods and the currency, such as `FY2014 to FY2026 · USD`. */
	readonly caption: string;
	/** Names the chart for a screen reader, such as `Income statement, FY2014 to FY2026`. */
	readonly label: string;
	readonly data: ChartSeriesProps;
}

/**
 * Returns card 2.2 for `statement` in `view`: three series as bars. The
 * annual view shows every fiscal year of the file, and the quarterly view the
 * latest 20 quarters. With `phone` set, the chart shows the latest 5 fiscal
 * years or 8 quarters. A quarterly value is derived where a line that it reads
 * is a derived quarter. The tooltip and the "Data" table write each amount
 * with the symbol of the currency.
 */
export function statementChart(
	file: CompanyFile,
	statement: StatementKey,
	view: PeriodView,
	name: string,
	phone = false,
): StatementChart {
	const block = file.financials[view];
	const from = windowStart(block, view, phone);
	const span = periodSpan(block.periods.slice(from));
	const format = amountFormat(file.company.currency);
	return {
		caption: [span, file.company.currency]
			.filter((part) => part !== "")
			.join(" · "),
		label: span === "" ? name : `${name}, ${span}`,
		data: {
			periods: block.periods.slice(from).map(toChartPeriod),
			series: SERIES[statement].map((source) =>
				toChartSeries(block, view, source, format, from),
			),
		},
	};
}
