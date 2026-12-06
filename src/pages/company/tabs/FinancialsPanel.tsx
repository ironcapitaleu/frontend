import * as React from "react";

import {
	ChartCard,
	type DataCell,
	DataCellText,
} from "../../../components/company/ChartCard";
import { PeriodBarChart } from "../../../components/company/PeriodBarChart";
import { Button } from "../../../components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "../../../components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "../../../components/ui/table";
import {
	ToggleGroup,
	ToggleGroupItem,
} from "../../../components/ui/toggle-group";
import { usePhone } from "../../../hooks/usePhone";
import type { CompanyFile } from "../../../lib/company/companyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import { saveCsvFile } from "../../../lib/saveCsvFile";
import { cn } from "../../../lib/utils";
import { CashBridgeCard, FcfComparisonCard } from "./CashFlowCards";
import { cashBridge } from "./cashBridge";
import { amountFormat, windowStart } from "./chartSeries";
import { type ComparisonKey, fcfComparisons } from "./fcfComparison";
import type { TabPanelProps } from "./index";
import { statementChart } from "./statementChart";
import { statementCsv, statementCsvName } from "./statementCsv";
import {
	cellFormat,
	type RowUnit,
	STATEMENTS,
	type StatementCell,
	type StatementKey,
	type StatementTable,
	statementTable,
} from "./statementTable";

/**
 * The first column stays fixed while the periods scroll sideways. On a phone,
 * a long line name wraps, so the column leaves room for the periods.
 */
const FIRST_COLUMN =
	"sticky left-0 z-10 bg-inherit max-md:min-w-32 max-md:max-w-40 max-md:whitespace-normal";

/**
 * The panel of Financials (DESIGN.md §8 "Financials"). The row of controls
 * holds the statement switch and the Annual / Quarterly switch on the left,
 * and the "Download CSV" button on the right. Card 2.1 draws three series
 * of the chosen statement as bars, and the last card shows its table, every
 * period newest first. The cash flow adds the cash bridge and free cash flow
 * against another measure between them. The button saves the table as a CSV
 * file. On a phone, the charts show fewer periods.
 */
export function FinancialsPanel({ file, period, periodSwitch }: TabPanelProps) {
	const phone = usePhone();
	const [statement, setStatement] = React.useState<StatementKey>("income");
	const table = React.useMemo(
		() => statementTable(file, statement, period),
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
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex flex-wrap items-center gap-3">
					<StatementSwitch value={statement} onChange={setStatement} />
					{periodSwitch}
				</div>
				<Button
					variant="outline"
					size="sm"
					className="btn-tactile print:hidden max-md:h-11 max-md:w-full"
					disabled={table.rows.length === 0}
					onClick={download}
				>
					Download CSV
				</Button>
			</div>
			<ChartCard
				number="2.1"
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
				<CashFlowCards file={file} view={period} phone={phone} />
			)}
			<StatementCard
				number={statement === "cashFlow" ? "2.4" : "2.2"}
				title={`${title} Table`}
				table={table}
				currency={currency}
			/>
		</div>
	);
}

/**
 * Cards 2.2 and 2.3 of the cash flow, side by side on a desktop. Both state
 * the same period, which the select of the bridge picks. It starts at the
 * latest period of the view.
 */
function CashFlowCards({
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
				number="2.2"
				bridge={cashBridge(block, view, index)}
				periods={periods}
				chosen={chosen}
				onChoose={setPicked}
				format={amountFormat(currency)}
				currency={currency}
			/>
			<FcfComparisonCard
				number="2.3"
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

/**
 * The card of the statement table. A line under the table explains the
 * dotted underline when a cell rests on a derived quarter. A view with no
 * figures shows one line that says so.
 */
function StatementCard({
	number,
	title,
	table,
	currency,
}: {
	number: string;
	title: string;
	table: StatementTable;
	currency: string;
}) {
	const titleId = React.useId();
	return (
		<Card role="region" aria-labelledby={titleId}>
			<CardHeader>
				<CardTitle>
					<h2 id={titleId} className="font-serif text-xl font-normal">
						{`${number} ${title}`}
					</h2>
				</CardTitle>
				<CardDescription>{table.caption}</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-3">
				{table.rows.length === 0 ? (
					<p className="text-muted-foreground">
						The company file holds no figures for this statement.
					</p>
				) : (
					<StatementGrid
						table={table}
						currency={currency}
						labelledBy={titleId}
					/>
				)}
				{table.hasDerived && (
					<p className="text-sm text-muted-foreground">
						A dotted underline marks a derived quarter. It is the fiscal year or
						the year to date minus the quarters before it. In the chart, a
						hatched bar marks a derived quarter.
					</p>
				)}
			</CardContent>
		</Card>
	);
}

/**
 * The statement table: one row per line and one column per period, newest
 * first. A margin row is muted and indented under the line it divides.
 */
function StatementGrid({
	table,
	currency,
	labelledBy,
}: {
	table: StatementTable;
	currency: string;
	labelledBy: string;
}) {
	const format = React.useMemo(() => cellFormat(currency), [currency]);
	return (
		<Table aria-labelledby={labelledBy}>
			<TableHeader>
				<TableRow>
					<TableHead scope="col" className={FIRST_COLUMN}>
						{currency}
					</TableHead>
					{table.periods.map((period) => (
						<TableHead
							key={period.endsOn}
							scope="col"
							className="text-right font-monospace"
						>
							{period.label}
						</TableHead>
					))}
				</TableRow>
			</TableHeader>
			<TableBody>
				{table.rows.map((row) => (
					<TableRow
						key={row.key}
						className={cn(row.margin && "text-muted-foreground")}
					>
						<TableHead
							scope="row"
							className={cn(
								FIRST_COLUMN,
								row.margin && "pl-6 font-normal text-muted-foreground",
							)}
						>
							{row.label}
						</TableHead>
						{row.cells.map((cell, index) => (
							<TableCell
								key={table.periods[index]?.endsOn ?? index}
								className="text-right font-monospace"
							>
								<DataCellText cell={toDataCell(cell, row.unit, format)} />
							</TableCell>
						))}
					</TableRow>
				))}
			</TableBody>
		</Table>
	);
}

function toDataCell(
	cell: StatementCell,
	unit: RowUnit,
	format: (unit: RowUnit, value: number) => string,
): DataCell {
	if (cell.value === null) return { kind: "missing" };
	return {
		kind: "value",
		text: format(unit, cell.value),
		derived: cell.derived,
	};
}
