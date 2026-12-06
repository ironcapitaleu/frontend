import * as React from "react";

import { ChartCard } from "../../../components/company/ChartCard";
import { PeriodBarChart } from "../../../components/company/PeriodBarChart";
import { Button } from "../../../components/ui/button";
import {
	ToggleGroup,
	ToggleGroupItem,
} from "../../../components/ui/toggle-group";
import { usePhone } from "../../../hooks/usePhone";
import type { CompanyFile } from "../../../lib/company/companyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import { saveCsvFile } from "../../../lib/saveCsvFile";
import { CashBridgeCard, FcfComparisonCard } from "./CashFlowCards";
import { cashBridge } from "./cashBridge";
import { amountFormat, windowStart } from "./chartSeries";
import { type ComparisonKey, fcfComparisons } from "./fcfComparison";
import type { TabPanelProps } from "./index";
import { statementChart } from "./statementChart";
import { statementCsv, statementCsvName } from "./statementCsv";
import {
	STATEMENTS,
	type StatementKey,
	statementTable,
} from "./statementTable";
import { StatementTreeCard } from "./StatementTreeCard";
import { defaultSpan, statementColumns } from "./statementTree";

/**
 * The panel of Financials (DESIGN.md §8 "Financials"). The statement switch
 * sits above the cards. Card 2.1 shows the statement as a table whose totals
 * roll up their lines, with the Annual / Quarterly switch, the span chips,
 * and the "Download all periods (CSV)" button. Card 2.2 draws three series of the
 * statement as bars. The cash flow adds the cash bridge and free cash flow
 * against another measure. On a phone, the charts and the table show fewer
 * periods.
 */
export function FinancialsPanel({ file, period, periodSwitch }: TabPanelProps) {
	const phone = usePhone();
	const [statement, setStatement] = React.useState<StatementKey>("income");
	const [spans, setSpans] = React.useState<Partial<Record<PeriodView, string>>>(
		{},
	);
	const table = React.useMemo(
		() => statementTable(file, statement, period),
		[file, statement, period],
	);
	const columns = React.useMemo(
		() => statementColumns(file, statement, period),
		[file, statement, period],
	);
	const { currency, tickers, cik } = file.company;
	const { label, title } =
		STATEMENTS.find(({ key }) => key === statement) ?? STATEMENTS[0];
	const chart = React.useMemo(
		() => statementChart(file, statement, period, label, phone),
		[file, statement, period, label, phone],
	);
	const download = () =>
		saveCsvFile(
			statementCsvName(tickers[0] ?? cik, statement, period),
			statementCsv(table, currency),
		);
	return (
		<div className="flex flex-col gap-6">
			<StatementSwitch value={statement} onChange={setStatement} />
			<StatementTreeCard
				key={statement}
				number="2.1"
				title={`${title} Table`}
				statement={statement}
				view={period}
				columns={columns}
				span={spans[period] ?? defaultSpan(period, phone)}
				onSpan={(span) => setSpans({ ...spans, [period]: span })}
				periodSwitch={periodSwitch}
				currency={currency}
				download={
					<Button
						variant="outline"
						size="sm"
						className="btn-tactile print:hidden max-md:h-11 max-md:w-full"
						disabled={table.rows.length === 0}
						onClick={download}
					>
						Download all periods (CSV)
					</Button>
				}
			/>
			<ChartCard
				number="2.2"
				title={title}
				caption={chart.caption}
				data={chart.data}
				chart={
					<PeriodBarChart
						periods={chart.data.periods}
						series={chart.data.series}
						label={chart.label}
					/>
				}
				className="min-w-0"
			/>
			{statement === "cashFlow" && (
				<CashFlowPair file={file} view={period} phone={phone} />
			)}
		</div>
	);
}

/**
 * Cards 2.3 and 2.4 of the cash flow, side by side on a desktop. Both state
 * the same period, which the select of the bridge picks. It starts at the
 * latest period of the view.
 */
function CashFlowPair({
	file,
	view,
	phone,
}: {
	file: CompanyFile;
	view: PeriodView;
	phone: boolean;
}) {
	const block = file.financials[view];
	const periods = React.useMemo(
		() => block.periods.slice(windowStart(block, view, phone)).reverse(),
		[block, view, phone],
	);
	const [picked, setPicked] = React.useState<string | null>(null);
	const [comparison, setComparison] =
		React.useState<ComparisonKey>("netIncome");
	const comparisons = React.useMemo(
		() => fcfComparisons(file, view, phone),
		[file, view, phone],
	);
	const chosen =
		periods.find(({ endsOn }) => endsOn === picked)?.endsOn ??
		periods[0]?.endsOn;
	if (chosen === undefined) return null;
	const { currency } = file.company;
	const index = block.periods.findIndex(({ endsOn }) => endsOn === chosen);
	return (
		<div className="grid gap-6 md:grid-cols-2 md:items-start">
			<CashBridgeCard
				number="2.3"
				bridge={cashBridge(block, view, index)}
				periods={periods}
				chosen={chosen}
				onChoose={setPicked}
				format={amountFormat(currency)}
				currency={currency}
			/>
			<FcfComparisonCard
				number="2.4"
				comparisons={comparisons}
				chosen={comparison}
				onChoose={setComparison}
				period={chosen}
				caption={currency}
			/>
		</div>
	);
}

/** The statement switch. One statement is always pressed. */
function StatementSwitch({
	value,
	onChange,
}: {
	value: StatementKey;
	onChange: (value: StatementKey) => void;
}) {
	return (
		<ToggleGroup
			aria-label="Statement"
			variant="outline"
			size="sm"
			value={[value]}
			onValueChange={(next) => {
				const picked = STATEMENTS.find(({ key }) => key === next[0]);
				if (picked) onChange(picked.key);
			}}
		>
			{STATEMENTS.map(({ key, label }) => (
				<ToggleGroupItem key={key} value={key}>
					{label}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	);
}
