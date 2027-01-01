import * as React from "react";
import { useNavigate, useParams } from "react-router";

import {
	ChartCard,
	type ChartSeriesProps,
} from "../../../components/company/ChartCard";
import {
	PeriodBarChart,
	type PeriodBarChartProps,
} from "../../../components/company/PeriodBarChart";
import { PeriodLineChart } from "../../../components/company/PeriodLineChart";
import { seriesColor } from "../../../components/company/periodChart";
import { BrandLoader } from "../../../components/ui/brand-loader";
import {
	ToggleGroup,
	ToggleGroupItem,
} from "../../../components/ui/toggle-group";
import { usePhone } from "../../../hooks/usePhone";
import { useStatementLayouts } from "../../../hooks/useStatementLayouts";
import type {
	CompanyFile,
	CompanyOrigins,
	FinancialsBlock,
} from "../../../lib/company/companyFile";
import type {
	StatementLayout,
	StatementLayouts,
} from "../../../lib/company/statementLayouts";
import {
	type PeriodView,
	statementPage,
	tabPath,
} from "../../../lib/company/tabs";
import type { StatementKey } from "../../../lib/company/types";
import { saveCsvFile } from "../../../lib/saveCsvFile";
import { cn } from "../../../lib/utils";
import { ChangeInAYearCard, OwnsAndOwesCard } from "./BalanceCards";
import { changeInAYear, ownsAndOwes } from "./balanceCards";
import { BridgeCard, FcfComparisonCard } from "./CashFlowCards";
import { cashBridge } from "./cashBridge";
import { cashBridgeFigures } from "./cashBridgeFacts";
import {
	amountFormat,
	formatPercentTick,
	hasValues,
	periodSpan,
	windowStart,
} from "./chartSeries";
import { chartSources } from "./chartSources";
import { type ComparisonKey, fcfComparisons } from "./fcfComparison";
import { incomeBridgeFigures } from "./incomeBridgeFacts";
import { costShares, incomeBridge } from "./incomeCards";
import type { TabPanelProps } from "./index";
import { isBankOrInsurer } from "./industryFlow";
import { layoutCostShares } from "./layoutCosts";
import { layoutBridge } from "./layoutIncome";
import { operatingIncomeProof } from "./notReported";
import { SaveChartButton } from "./SaveChartButton";
import { statementCsv, statementCsvName } from "./statementCsv";
import {
	BRIDGE_ROWS,
	defaultTicks,
	pinnedTotals,
	tickedChart,
	tickedRows,
	togglePin,
	toggleTick,
} from "./statementLink";
import { STATEMENTS, statementTable } from "./statementTable";
import { type PhoneShows, StatementTreeCard } from "./StatementTreeCard";
import {
	defaultSpan,
	layoutOf,
	presentNodes,
	SPAN_OPTIONS,
	spanColumns,
	statementColumns,
	statementTree,
} from "./statementTree";
import { useFactsSheet } from "./useFactsSheet";
import { restsOnDerivedQuarter, rowFigure, valueFacts } from "./valueFacts";

/**
 * The panel of Financials (DESIGN.md §8 "Financials"). It loads the statement
 * layouts, and then draws {@link FinancialsCards}. If the layouts do not load,
 * or do not match their schema, it says that the statements did not load. The
 * address holds the statement: the switch opens the address of the chosen
 * statement, and the cards keep their spans, ticks, and pins.
 */
export function FinancialsPanel(props: TabPanelProps) {
	const state = useStatementLayouts();
	const { symbol = "" } = useParams();
	const navigate = useNavigate();
	if (state.status === "loading") {
		return (
			<div className="flex justify-center py-16">
				<BrandLoader label="Loading statements" />
			</div>
		);
	}
	if (state.status === "failed") {
		return (
			<p role="alert" className="py-16 text-center text-muted-foreground">
				The statements did not load. Something went wrong on our side. Try again
				in a moment.
			</p>
		);
	}
	return (
		<FinancialsCards
			file={props.file}
			period={props.period}
			layouts={state.layouts}
			statement={props.tab.statement ?? "income"}
			onStatement={(next) =>
				navigate(tabPath(symbol, statementPage(next), props.period))
			}
		/>
	);
}

/**
 * The cards of Financials for loaded `layouts`. The statement switch
 * sits above the cards. Card 2.1 shows the statement as a table whose totals
 * roll up their lines, with the span chips and the "Download all periods
 * (CSV)" button. Card 2.2 charts the rows ticked in the table, over the periods
 * the table shows. The income statement adds the bridge from revenue to net
 * income and the cost structure. The cash flow adds the cash bridge and free
 * cash flow against another measure. The cards share the pinned periods and one
 * lit period: a period header or a bar pins its period, and the pointer lights a
 * period in every card. Escape clears the pin, from any control of the
 * `<section>` around the cards.
 */
export function FinancialsCards({
	file,
	period,
	layouts,
	statement,
	onStatement,
}: Omit<TabPanelProps, "tab"> & {
	readonly layouts: StatementLayouts;
	readonly statement: StatementKey;
	readonly onStatement: (statement: StatementKey) => void;
}) {
	const phone = usePhone();
	const { currency, tickers, cik, template } = file.company;
	const layout = layoutOf(layouts, template);
	const [shows, setShows] = React.useState<PhoneShows>("figures");
	const [spans, setSpans] = React.useState<Partial<Record<PeriodView, string>>>(
		{},
	);
	const [ticks, setTicks] = React.useState(() => defaultTicks(layout));
	const [pinsByView, setPinsByView] = React.useState<
		Readonly<Record<PeriodView, readonly string[]>>
	>({ annual: [], quarterly: [] });
	const [lit, setLit] = React.useState<string | null>(null);
	const [litRow, setLitRow] = React.useState<string | null>(null);
	const pins = pinsByView[period];
	const setPins = (next: readonly string[]) =>
		setPinsByView({ ...pinsByView, [period]: next });
	const pin = (end: string, additive: boolean) =>
		setPins(togglePin(pins, end, additive));
	const columns = React.useMemo(
		() => statementColumns(file, statement, period),
		[file, statement, period],
	);
	const span = spans[period] ?? defaultSpan(period, phone);
	const shown = React.useMemo(
		() =>
			spanColumns(
				columns,
				SPAN_OPTIONS[period].find(({ label }) => label === span) ??
					SPAN_OPTIONS[period][0],
			),
		[columns, period, span],
	);
	const nodes = React.useMemo(
		() => presentNodes(statementTree(statement, layout), columns),
		[statement, layout, columns],
	);
	const { title } =
		STATEMENTS.find(({ key }) => key === statement) ?? STATEMENTS[0];
	const ticked = React.useMemo(
		() => tickedRows(nodes, ticks[statement]),
		[nodes, ticks, statement],
	);
	const slots = React.useMemo(
		() => new Map(ticked.map(({ node, slot }) => [node.key, slot])),
		[ticked],
	);
	const chart = React.useMemo(
		() => tickedChart(ticked, shown, amountFormat(currency)),
		[ticked, shown, currency],
	);
	const chartTitle =
		ticked.length === 0
			? "Tick Rows in the Table"
			: ticked.map(({ node }) => node.label).join(", ");
	const bars = (controls?: Partial<PeriodBarChartProps>) => (
		<PeriodBarChart
			periods={chart.periods}
			series={chart.series}
			label={`${title}, ticked rows`}
			colors={ticked.map(({ slot }) => seriesColor(slot))}
			{...controls}
		/>
	);
	const csvTable = React.useMemo(
		() => statementTable(nodes, columns),
		[nodes, columns],
	);
	const download = () =>
		saveCsvFile(
			statementCsvName(tickers[0] ?? cik, statement, period),
			statementCsv(csvTable, currency),
		);
	const cards = React.useRef<HTMLDivElement>(null);
	React.useEffect(() => {
		if (pins.length === 0) return;
		const clearPins = (event: KeyboardEvent) => {
			// The section of the tab also holds the period switch, which sits above the cards.
			const tab = cards.current?.closest("section") ?? cards.current;
			if (event.key !== "Escape" || !tab?.contains(event.target as Node)) {
				return;
			}
			// The pin uses the key, so it does not also leave a paused feedback mode.
			event.preventDefault();
			setPinsByView((views) => ({ ...views, [period]: [] }));
		};
		document.addEventListener("keydown", clearPins);
		return () => document.removeEventListener("keydown", clearPins);
	}, [pins, period]);
	return (
		<div ref={cards} className="flex flex-col gap-6">
			<StatementSwitch value={statement} onChange={onStatement} />
			<StatementTreeCard
				key={statement}
				number="2.1"
				title={title}
				file={file}
				statement={statement}
				nodes={nodes}
				view={period}
				columns={columns}
				shown={shown}
				span={span}
				onSpan={(next) => setSpans({ ...spans, [period]: next })}
				shows={shows}
				onShows={setShows}
				currency={currency}
				onDownload={download}
				downloadDisabled={csvTable.rows.length === 0}
				operatingIncomeProof={operatingIncomeProof(file, layout, statement)}
				link={{
					slots,
					onTick: (key) =>
						setTicks({
							...ticks,
							[statement]: toggleTick(ticks[statement], key, slots),
						}),
					pins,
					onPin: pin,
					lit,
					onLight: setLit,
					litRow,
				}}
			/>
			<ChartCard
				number="2.2"
				title={chartTitle}
				caption={chartCaption(chart, currency)}
				data={chart}
				chart={
					<div className="flex flex-col gap-4">
						{bars({ pinned: pins, lit, onLight: setLit, onPin: pin })}
						<PinnedTotals
							data={chart}
							pins={pins}
							statement={statement}
							format={amountFormat(currency)}
						/>
					</div>
				}
				className="min-w-0"
				actions={
					hasValues(chart) && (
						<SaveChartButton
							file={file}
							tab="financials"
							statement={statement}
							view={period}
							title={chartTitle}
							caption={chartCaption(chart, currency)}
							chart={bars()}
							sources={({ values }) =>
								chartSources(file, chart, (key, end) => {
									const row = ticked.find(({ node }) => node.key === key);
									return row
										? valueFacts(file, values, period, rowFigure(row.node), end)
										: null;
								})
							}
						/>
					)
				}
			/>
			{statement === "income" && (
				<IncomePair
					file={file}
					layout={layout}
					view={period}
					phone={phone}
					pins={pins}
					onChoose={(end) => setPins([end])}
					onLightRow={setLitRow}
				/>
			)}
			{statement === "balance" && (
				<BalancePair
					file={file}
					view={period}
					pins={pins}
					onLightRow={setLitRow}
				/>
			)}
			{statement === "cashFlow" && (
				<CashFlowPair
					file={file}
					view={period}
					phone={phone}
					pins={pins}
					onChoose={(end) => setPins([end])}
					onLightRow={(key) =>
						setLitRow(key === null ? null : (BRIDGE_ROWS[key] ?? null))
					}
				/>
			)}
		</div>
	);
}

/** Names the periods of card 2.2 and the currency, such as `FY2022 to FY2026 · USD`. */
function chartCaption(chart: ChartSeriesProps, currency: string): string {
	const newest = chart.periods[0]?.label;
	const oldest = chart.periods.at(-1)?.label;
	if (newest === undefined) return currency;
	return `${newest === oldest ? newest : `${oldest} to ${newest}`} · ${currency}`;
}

/**
 * The change and the sum of each ticked row over the pinned periods, under
 * card 2.2. It shows when two or more periods are pinned. A balance sheet
 * states a moment, so it shows the change alone.
 */
function PinnedTotals({
	data,
	pins,
	statement,
	format,
}: {
	data: ChartSeriesProps;
	pins: readonly string[];
	statement: StatementKey;
	format: (value: number) => string;
}) {
	const totals = pinnedTotals(data, pins, statement);
	if (totals.length === 0) return null;
	const labels = data.periods
		.filter(({ end }) => pins.includes(end))
		.map(({ label }) => label)
		.reverse();
	const signed = (value: number | null) =>
		value === null ? "—" : `${value > 0 ? "+" : ""}${format(value)}`;
	return (
		<section aria-label="Pinned periods" className="flex flex-col gap-2">
			<p className="text-sm text-muted-foreground">
				Pinned: {labels.join(", ")}
			</p>
			<table className="w-full text-sm">
				<thead>
					<tr className="text-xs text-muted-foreground">
						<th scope="col" className="text-left font-normal">
							Row
						</th>
						<th scope="col" className="text-right font-normal">
							Change, {labels[0]} to {labels.at(-1)}
						</th>
						{statement !== "balance" && (
							<th scope="col" className="text-right font-normal">
								Sum
							</th>
						)}
					</tr>
				</thead>
				<tbody>
					{totals.map(({ key, name, change, sum }) => (
						<tr key={key}>
							<th scope="row" className="text-left font-normal">
								{name}
							</th>
							<td className="text-right font-monospace">{signed(change)}</td>
							{statement !== "balance" && (
								<td className="text-right font-monospace">
									{sum === null ? "—" : format(sum)}
								</td>
							)}
						</tr>
					))}
				</tbody>
			</table>
		</section>
	);
}

/**
 * Cards 2.3 and 2.4 of the balance sheet, side by side on a desktop. Both
 * state the newest pinned period of the view, or the latest period when no
 * period of the view is pinned.
 */
function BalancePair({
	file,
	view,
	pins,
	onLightRow,
}: {
	file: CompanyFile;
	view: PeriodView;
	pins: readonly string[];
	onLightRow: (row: string | null) => void;
}) {
	const block = file.financials[view];
	const pinned = block.periods
		.map(({ endsOn }, at) => (pins.includes(endsOn) ? at : -1))
		.reduce((newest, at) => Math.max(newest, at), -1);
	const index = pinned >= 0 ? pinned : block.periods.length - 1;
	const period = block.periods[index];
	if (period === undefined) return null;
	const read = (line: string) => block.line(line)[index] ?? null;
	const shared = {
		period: period.label,
		format: amountFormat(file.company.currency),
		currency: file.company.currency,
		file,
		view,
		onLightRow,
	};
	return (
		<div className="grid gap-6 md:grid-cols-2 md:items-start">
			<OwnsAndOwesCard number="2.3" stacks={ownsAndOwes(read)} {...shared} />
			<ChangeInAYearCard
				number="2.4"
				changes={changeInAYear(block, view, index)}
				{...shared}
			/>
		</div>
	);
}

/**
 * Cards 2.3 and 2.4 of the cash flow, side by side on a desktop. Both state
 * the same period: the newest pinned period that the cards show, or the
 * latest period when they show no pinned period. The select of the bridge
 * pins its period alone.
 */
function CashFlowPair({
	file,
	view,
	phone,
	pins,
	onChoose,
	onLightRow,
}: {
	file: CompanyFile;
	view: PeriodView;
	phone: boolean;
	pins: readonly string[];
	onChoose: (end: string) => void;
	onLightRow: (key: string | null) => void;
}) {
	const block = file.financials[view];
	const { periods, chosen, index } = useBridgePeriod(block, view, phone, pins);
	const [comparison, setComparison] =
		React.useState<ComparisonKey>("netIncome");
	const comparisons = React.useMemo(
		() => fcfComparisons(file, view, phone),
		[file, view, phone],
	);
	const choices = React.useMemo(
		() => cashBridgeFigures(block, view, periods),
		[block, view, periods],
	);
	const facts = useFactsSheet({
		file,
		factsOf: ({ values }, figure, end) =>
			valueFacts(file, values, view, figure, end),
		...choices,
	});
	const factsOf = ({ values }: CompanyOrigins, key: string, end: string) => {
		const figure = choices.figures.find((one) => one.key === key);
		return figure ? valueFacts(file, values, view, figure, end) : null;
	};
	const isDerived = (key: string) => {
		const figure = choices.figures.find((one) => one.key === key);
		return (
			figure !== undefined && restsOnDerivedQuarter(block, view, figure, index)
		);
	};
	if (chosen === undefined) return null;
	const { currency } = file.company;
	return (
		<div className="grid gap-6 md:grid-cols-2 md:items-start">
			<BridgeCard
				file={file}
				view={view}
				factsOf={factsOf}
				isDerived={isDerived}
				number="2.3"
				statement="cashFlow"
				title="Cash Bridge"
				description="From net income to the net change in cash"
				bridge={cashBridge(block, view, index)}
				periods={periods}
				chosen={chosen}
				onChoose={onChoose}
				onLightRow={onLightRow}
				onFacts={(row) => facts.show(row, chosen)}
				format={amountFormat(currency)}
				currency={currency}
			/>
			<FcfComparisonCard
				number="2.4"
				file={file}
				view={view}
				comparisons={comparisons}
				chosen={comparison}
				onChoose={setComparison}
				period={chosen}
				caption={currency}
			/>
			{facts.sheet}
		</div>
	);
}

/**
 * Cards 2.3 and 2.4 of the income statement, side by side on a desktop. For a
 * bank and an insurer, both follow `layout`. The bridge states the newest
 * pinned period that its select lists, or the latest period. The select pins
 * its period alone. The cost structure draws every period of the window. When
 * no cost has a share there, the bridge stands alone.
 */
function IncomePair({
	file,
	layout,
	view,
	phone,
	pins,
	onChoose,
	onLightRow,
}: {
	file: CompanyFile;
	layout: StatementLayout;
	view: PeriodView;
	phone: boolean;
	pins: readonly string[];
	onChoose: (end: string) => void;
	onLightRow: (key: string | null) => void;
}) {
	const block = file.financials[view];
	const { periods, chosen, index } = useBridgePeriod(block, view, phone, pins);
	const followsLayout = isBankOrInsurer(file.company.template);
	const shares = React.useMemo(
		() =>
			followsLayout
				? layoutCostShares(block, layout.income, view, phone)
				: costShares(block, view, phone),
		[block, layout, followsLayout, view, phone],
	);
	const { figureAt, ...choices } = React.useMemo(
		() =>
			incomeBridgeFigures({
				block,
				rows: layout.income,
				followsLayout,
				view,
				periods,
			}),
		[block, layout, followsLayout, view, periods],
	);
	const factsOf = ({ values }: CompanyOrigins, key: string, end: string) => {
		const figure = figureAt(key, end);
		const shown = figure && valueFacts(file, values, view, figure, end);
		return shown && { ...shown, name: figure.label };
	};
	const facts = useFactsSheet({
		file,
		factsOf: (known, { key }, end) => factsOf(known, key, end),
		...choices,
	});
	if (chosen === undefined) return null;
	const { currency } = file.company;
	const isDerived = (key: string) => {
		const figure = figureAt(key, chosen);
		return figure !== null && restsOnDerivedQuarter(block, view, figure, index);
	};
	const hasCosts = shares.series.length > 0;
	const onlyCost = shares.series.length === 1 ? shares.series[0].name : null;
	const costCaption = `${onlyCost ?? "Each cost"} as a share of revenue · percent`;
	const costLines = (
		<PeriodLineChart
			periods={shares.periods}
			series={shares.series}
			label={`${onlyCost ?? "Costs"} as a share of revenue`}
			formatTick={formatPercentTick}
		/>
	);
	return (
		<div
			className={cn("grid gap-6 md:items-start", hasCosts && "md:grid-cols-2")}
		>
			<BridgeCard
				file={file}
				view={view}
				factsOf={factsOf}
				isDerived={isDerived}
				number="2.3"
				statement="income"
				title="Revenue to Net Income"
				description="Where the revenue of the period goes"
				bridge={
					followsLayout
						? layoutBridge(block, layout.income, view, index)
						: incomeBridge(block, view, index)
				}
				periods={periods}
				chosen={chosen}
				onChoose={onChoose}
				onLightRow={onLightRow}
				onFacts={(row) => facts.show(row, chosen)}
				format={amountFormat(currency)}
				currency={currency}
			/>
			{hasCosts && (
				<ChartCard
					number="2.4"
					title="Cost Structure"
					caption={costCaption}
					data={shares}
					className="min-w-0"
					chart={costLines}
					actions={
						hasValues(shares) && (
							<SaveChartButton
								file={file}
								tab="financials"
								statement="income"
								view={view}
								title="Cost Structure"
								caption={`${periodSpan(shares.periods)} · ${costCaption}`}
								chart={costLines}
								sources={[{ filings: null, isCalculated: true }]}
							/>
						)
					}
				/>
			)}
			{facts.sheet}
		</div>
	);
}

/**
 * The periods that the select of a bridge lists, newest first, and the
 * period that the bridge states: the newest pinned period of the list, or
 * else the latest. `index` is its place in the block, or `-1` when the block
 * has no period.
 */
function useBridgePeriod(
	block: FinancialsBlock,
	view: PeriodView,
	phone: boolean,
	pins: readonly string[],
) {
	const periods = React.useMemo(
		() => block.periods.slice(windowStart(block, view, phone)).reverse(),
		[block, view, phone],
	);
	const chosen = (
		periods.find(({ endsOn }) => pins.includes(endsOn)) ?? periods[0]
	)?.endsOn;
	const index = block.periods.findIndex(({ endsOn }) => endsOn === chosen);
	return { periods, chosen, index };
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
