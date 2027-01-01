import * as React from "react";

import {
	TALL_BUTTON,
	TALL_SELECT,
} from "../../../components/company/cardControls";
import { CardHeading, CardNote } from "../../../components/company/ChartCard";
import { PeriodLineChart } from "../../../components/company/PeriodLineChart";
import type { ValueFacts } from "../../../components/company/ValueFactsSheet";
import { Button } from "../../../components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
} from "../../../components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "../../../components/ui/select";
import {
	ToggleGroup,
	ToggleGroupItem,
} from "../../../components/ui/toggle-group";
import type {
	CompanyFile,
	CompanyOrigins,
	FiscalPeriod,
} from "../../../lib/company/companyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import type { Nullable, StatementKey } from "../../../lib/company/types";
import { selectsText } from "../../../lib/selectsText";
import { cn } from "../../../lib/utils";
import {
	type BridgeAxis,
	type BridgeRow,
	type BarSpan,
	barSpan,
	bridgeAxis,
	bridgeColor,
	bridgeRows,
	type Bridge,
	type CutEnds,
	cutEnds,
	placeOnAxis,
} from "./cashBridge";
import { periodSpan } from "./chartSeries";
import { chartSources } from "./chartSources";
import { FactsCard } from "./FactsCard";
import type { ComparisonKey, FcfComparison } from "./fcfComparison";
import { SaveChartButton } from "./SaveChartButton";

/** Props for {@link BridgeCard}. */
export interface BridgeCardProps {
	readonly file: CompanyFile;
	readonly view: PeriodView;
	/** Returns the filed facts of the row `key` in the period that ends on `end`, from the origins that are `known`. */
	readonly factsOf: (
		known: CompanyOrigins,
		key: string,
		end: string,
	) => Nullable<ValueFacts>;
	/** Whether the value of the row `key` rests on a derived quarter in the chosen period. */
	readonly isDerived: (key: string) => boolean;
	readonly number: string;
	/** The title of the card, such as `Cash Bridge`. */
	readonly title: string;
	/** Where the bridge starts and ends, such as `From net income to the net change in cash`. */
	readonly description: string;
	/** The bridge of the chosen period, or `null` when the file lacks a line it needs. */
	readonly bridge: Bridge | null;
	/** The statement that holds the card. */
	readonly statement: StatementKey;
	/** The periods that the reader can choose, newest first. */
	readonly periods: readonly FiscalPeriod[];
	/** The end date of the chosen period. */
	readonly chosen: string;
	readonly onChoose: (endsOn: string) => void;
	/** Writes an amount with the symbol of the currency, such as `$145.1B`. */
	readonly format: (value: number) => string;
	readonly currency: string;
	/** Gets the key of the row under the pointer, or `null` when the pointer leaves the bridge. */
	readonly onLightRow?: (key: string | null) => void;
	/** Opens the filed facts of the row `key`. */
	readonly onFacts: (key: string) => void;
}

/**
 * Card 2.3 of the cash flow and of the income statement (DESIGN.md §8
 * "Financials"): the bridge of one period, such as from net income to the net
 * change in cash. A section with a label names its roll-up and its total. A
 * step runs from the running total: `chart-1` when it adds to the total,
 * `chart-3` when it takes from it. A total is a
 * `muted-foreground` bar from zero, and free cash flow an ink (`primary`) one. A
 * derived quarter draws hatched bars and a line under the bridge says why.
 * Another line says when the card computes a total that the file lacks.
 * The select in the header picks the period. The row under the pointer
 * goes to `onLightRow`, so the table can light it. A click or a tap on a row
 * opens its filed facts, and the "Facts" button opens the first row.
 */
export function BridgeCard({
	file,
	view,
	factsOf,
	isDerived,
	statement,
	number,
	title,
	description,
	bridge,
	periods,
	chosen,
	onChoose,
	format,
	currency,
	onLightRow,
	onFacts,
}: BridgeCardProps) {
	const titleId = React.useId();
	const label =
		periods.find(({ endsOn }) => endsOn === chosen)?.label ?? chosen;
	const rows = bridge === null ? [] : bridgeRows(bridge);
	const [first] = rows;
	const derivedNote =
		bridge?.derived === true
			? `${label} is a derived quarter: the year to date minus the quarters before it. Its bars are hatched.`
			: undefined;
	return (
		<Card role="region" aria-labelledby={titleId} className="min-w-0">
			<CardHeader>
				<CardHeading id={titleId} number={number} title={title} />
				<CardDescription>
					{description} · {currency}
				</CardDescription>
				<CardAction className="flex flex-wrap justify-end gap-2">
					{first !== undefined && (
						<Button
							variant="outline"
							className={cn("btn-tactile print:hidden", TALL_BUTTON)}
							aria-haspopup="dialog"
							onClick={() => onFacts(first.key)}
						>
							Facts
						</Button>
					)}
					<Select
						value={chosen}
						onValueChange={(next) => onChoose(String(next))}
					>
						<SelectTrigger
							aria-label="Period of the bridge"
							className={cn("btn-tactile font-monospace", TALL_SELECT)}
						>
							<SelectValue>{() => label}</SelectValue>
						</SelectTrigger>
						<SelectContent>
							{periods.map((period) => (
								<SelectItem key={period.endsOn} value={period.endsOn}>
									{period.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					{bridge !== null && first !== undefined && (
						<SaveChartButton
							file={file}
							tab="financials"
							statement={statement}
							view={view}
							title={title}
							caption={`${label} · ${currency}`}
							period={label}
							note={
								[bridge.note, derivedNote].filter(Boolean).join(" ") || null
							}
							chart={
								<BridgeTable
									bridge={bridge}
									format={format}
									labelledBy={titleId}
								/>
							}
							sources={(known) =>
								chartSources(
									file,
									{
										periods: [{ end: chosen }],
										series: rows.map(({ key, value }) => ({
											key,
											points: [{ value, derived: isDerived(key) }],
										})),
									},
									(key, end) => factsOf(known, key, end),
								)
							}
						/>
					)}
				</CardAction>
			</CardHeader>
			<CardContent className="flex flex-col gap-3">
				{bridge === null ? (
					<p className="text-muted-foreground">
						The company file lacks a line of the bridge in {label}.
					</p>
				) : (
					<BridgeTable
						bridge={bridge}
						format={format}
						labelledBy={titleId}
						onLightRow={onLightRow}
						onOpenRow={onFacts}
					/>
				)}
				{first !== undefined && (
					<CardNote
						note={
							<span className="print:hidden">
								Click or tap a row to see the filed facts behind its value.
							</span>
						}
					/>
				)}
				{bridge?.note !== undefined && (
					<p className="text-sm text-muted-foreground">{bridge.note}</p>
				)}
				{derivedNote !== undefined && (
					<p className="text-sm text-muted-foreground">{derivedNote}</p>
				)}
			</CardContent>
		</Card>
	);
}

/** Props for {@link BridgeTable}. */
export interface BridgeTableProps {
	readonly bridge: Bridge;
	/** Writes the amount of a row, such as `$145.1B`. */
	readonly format: (value: number) => string;
	/** The id of the element that names the table. */
	readonly labelledBy: string;
	/** Gets the key of the row under the pointer, or `null` when the pointer leaves the table. */
	readonly onLightRow?: (key: string | null) => void;
	/** Gets the key of the row that the reader clicks or taps. Leave it out for rows that open nothing. */
	readonly onOpenRow?: (key: string) => void;
	/** The span of the bars. Leave it out for {@link bridgeAxis}. */
	readonly axis?: BridgeAxis;
	/** The color of the bar of a row. Leave it out for {@link bridgeColor}. */
	readonly colorOf?: (row: BridgeRow) => string;
	/** Writes the text beside the bar of a row. Leave it out to write the amount with `format`. */
	readonly describe?: (row: BridgeRow) => string;
}

/**
 * The rows of a bridge as a table: the line, its bar, and its amount. The
 * bars share one axis, bounded by {@link bridgeAxis} unless `axis` sets it.
 * When the axis reaches below zero, a faint tint covers that part of every
 * row. When it starts above zero, no zero line draws, and each bar from zero
 * ends in a break mark at the low end.
 */
export function BridgeTable({
	bridge,
	format,
	labelledBy,
	onLightRow,
	onOpenRow,
	axis = bridgeAxis(bridge),
	colorOf = bridgeColor,
	describe = (row) => format(row.value),
}: BridgeTableProps) {
	const place = (value: number) => placeOnAxis(value, axis);
	const row = (one: BridgeRow) => (
		<BridgeBar
			key={one.key}
			row={one}
			derived={bridge.derived}
			cut={cutEnds(one, axis)}
			span={barSpan(one, axis)}
			fill={colorOf(one)}
			text={describe(one)}
			zeroOnAxis={axis.low <= 0 && axis.high >= 0}
			place={place}
			onLight={() => onLightRow?.(one.key)}
			onOpen={onOpenRow && (() => onOpenRow(one.key))}
		/>
	);
	return (
		<div className="@container/bridge">
			<table
				aria-labelledby={labelledBy}
				className="w-full border-collapse"
				onMouseLeave={() => onLightRow?.(null)}
			>
				{bridge.sections.map((section) => (
					<tbody key={section.key}>
						{section.label !== null && (
							<tr className="border-b">
								<th
									scope="rowgroup"
									className="pt-3 pb-1 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase"
								>
									{section.label}
								</th>
								<td aria-hidden="true" />
								<td className="pt-3 pb-1 text-right font-monospace text-xs text-muted-foreground">
									{format(section.total)}
								</td>
							</tr>
						)}
						{section.rows.map(row)}
					</tbody>
				))}
				<tbody className="border-t">{bridge.closing.map(row)}</tbody>
			</table>
		</div>
	);
}

/** A break across the end of a bar that the axis cuts, in the color of the row. */
const BREAK =
	"repeating-linear-gradient(120deg, var(--row-color, var(--background)) 0 2px, transparent 2px 4px)";

/**
 * One row of the bridge. The bar is hidden from a screen reader, which reads
 * the amount. A step draws a dashed mark where it starts, so a step that
 * crosses zero never reads as a bar from zero.
 */
function BridgeBar({
	row,
	derived,
	cut,
	span,
	fill,
	text,
	zeroOnAxis,
	place,
	onLight,
	onOpen,
}: {
	row: BridgeRow;
	derived: boolean;
	cut: CutEnds;
	span: BarSpan;
	fill: string;
	text: string;
	/** `false` when the axis starts above zero, so no zero line draws. */
	zeroOnAxis: boolean;
	place: (value: number) => number;
	onLight: () => void;
	/** Opens the row, or `undefined` when the row opens nothing. */
	onOpen?: () => void;
}) {
	const { left, width } = span;
	const zero = place(0);
	const open = () => {
		if (!selectsText()) onOpen?.();
	};
	return (
		<tr
			onMouseEnter={onLight}
			// The "Facts" button is the keyboard path to the same view.
			onClick={onOpen && open}
			className={cn(
				onOpen &&
					"cursor-pointer hover:bg-accent hover:[--row-color:var(--accent)] max-md:h-11",
			)}
		>
			<th
				scope="row"
				className={cn(
					"w-28 py-1.5 pr-3 text-left text-sm font-normal @md/bridge:w-48",
					row.total && "font-semibold",
				)}
			>
				{row.label}
			</th>
			<td aria-hidden="true" className="relative py-1.5">
				{zero > 0 && (
					<span
						data-part="below-zero"
						className="absolute inset-y-0 left-0 bg-stripe"
						style={{ width: `${zero}%` }}
					/>
				)}
				{zeroOnAxis && (
					<span
						className="absolute inset-y-0 w-px bg-foreground"
						style={{ left: `${zero}%` }}
					/>
				)}
				{!row.fromZero && (
					<span
						data-part="step-start"
						className="absolute inset-y-0 border-l border-dashed border-muted-foreground"
						style={{ left: `${place(row.from)}%` }}
					/>
				)}
				<span
					className="relative block h-4 rounded-[2px]"
					style={{
						marginLeft: `${left}%`,
						width: `${width}%`,
						background: derived
							? `repeating-linear-gradient(45deg, ${fill} 0 3px, var(--row-color, var(--background)) 3px 5px)`
							: fill,
					}}
				>
					{cut.low && <BarBreak side="left" />}
					{cut.high && <BarBreak side="right" />}
				</span>
			</td>
			<td
				className={cn(
					"w-16 py-1.5 pl-3 text-right font-monospace text-sm whitespace-nowrap @md/bridge:w-20",
					row.total && "font-semibold",
				)}
			>
				{text}
			</td>
		</tr>
	);
}

/** The break mark at the end of a bar past the bound of the axis. */
function BarBreak({ side }: { side: "left" | "right" }) {
	return (
		<span
			data-part="break"
			className={cn(
				"absolute -inset-y-1 w-1.5",
				side === "left" ? "-left-0.5" : "-right-0.5",
			)}
			style={{ background: BREAK }}
		/>
	);
}

/** Props for {@link FcfComparisonCard}. */
export interface FcfComparisonCardProps {
	readonly number: string;
	readonly file: CompanyFile;
	readonly view: PeriodView;
	/** The comparisons that the file has data for, in the order of the switch. */
	readonly comparisons: readonly FcfComparison[];
	readonly chosen: ComparisonKey;
	readonly onChoose: (key: ComparisonKey) => void;
	/** The end date of the period whose ratio the card states. */
	readonly period: string;
	readonly caption: string;
}

/**
 * Card 2.4 of the cash flow (DESIGN.md §8 "Financials"): free cash flow set
 * against one other measure, picked in a switch. The card states the ratio of
 * the chosen period in large mono figures, then draws both measures as lines
 * on one axis. The "Facts" button opens the filed facts of the first line with a
 * value in that period. The selects of the view reach each other value of the lines.
 */
export function FcfComparisonCard({
	number,
	file,
	view,
	comparisons,
	chosen,
	onChoose,
	period,
	caption,
}: FcfComparisonCardProps) {
	const comparison =
		comparisons.find(({ key }) => key === chosen) ?? comparisons[0];
	if (comparison === undefined) return null;
	const index = comparison.data.periods.findIndex(({ end }) => end === period);
	const ratio = comparison.ratios[index] ?? null;
	const periodLabel = comparison.data.periods[index]?.label ?? "";
	const unit = comparison.unit ?? caption;
	const lines = (
		<PeriodLineChart
			periods={comparison.data.periods}
			series={comparison.data.series}
			label={`Free cash flow against ${comparison.label.toLowerCase()}`}
			formatTick={comparison.formatTick}
		/>
	);
	return (
		<FactsCard
			card={{
				number,
				title: `Free Cash Flow vs ${comparison.title}`,
				caption: `${comparison.question} · ${unit}`,
				form: "lines",
				data: comparison.data,
			}}
			file={file}
			tab="financials"
			statement="cashFlow"
			view={view}
			period={period}
			picture={lines}
			pictureCaption={[periodSpan(comparison.data.periods), unit]
				.filter(Boolean)
				.join(" · ")}
			chart={() => (
				<div className="flex flex-col gap-4">
					<ToggleGroup
						aria-label="Compare free cash flow with"
						variant="outline"
						size="sm"
						className="flex-wrap"
						value={[comparison.key]}
						onValueChange={(next) => {
							const picked = comparisons.find(({ key }) => key === next[0]);
							if (picked) onChoose(picked.key);
						}}
					>
						{comparisons.map(({ key, label }) => (
							<ToggleGroupItem key={key} value={key} className="max-md:h-11">
								{label}
							</ToggleGroupItem>
						))}
					</ToggleGroup>
					<p className="flex flex-wrap items-baseline gap-x-3 border-y py-2 text-left">
						<span className="font-monospace text-3xl">
							{ratio === null ? "—" : comparison.formatRatio(ratio)}
						</span>
						<span className="text-muted-foreground">
							{`${comparison.ratioMeaning} · ${periodLabel}`}
						</span>
					</p>
					{lines}
				</div>
			)}
		/>
	);
}
