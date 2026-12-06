import * as React from "react";

import { ChartCard } from "../../../components/company/ChartCard";
import { PeriodLineChart } from "../../../components/company/PeriodLineChart";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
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
import type { FiscalPeriod } from "../../../lib/company/companyFile";
import { cn } from "../../../lib/utils";
import type { BridgeRow, CashBridge } from "./cashBridge";
import type { ComparisonKey, FcfComparison } from "./fcfComparison";

/**
 * The colors of the bridge. A color says what a bar does to the cash: a step
 * that adds cash, a step that takes cash away, a total, or free cash flow.
 */
const BRIDGE_COLOR = {
	inflow: "var(--chart-1)",
	outflow: "var(--chart-3)",
	total: "var(--muted-foreground)",
	freeCashFlow: "var(--primary)",
} as const;

/** Returns the color of a bridge row from its sign and kind. */
function bridgeColor({ tone, total, value }: BridgeRow): string {
	if (tone === "freeCashFlow") return BRIDGE_COLOR.freeCashFlow;
	if (total) return BRIDGE_COLOR.total;
	return value < 0 ? BRIDGE_COLOR.outflow : BRIDGE_COLOR.inflow;
}

/** Props for {@link CashBridgeCard}. */
export interface CashBridgeCardProps {
	readonly number: string;
	/** The bridge of the chosen period, or `null` when the file lacks a line it needs. */
	readonly bridge: CashBridge | null;
	/** The periods that the reader can choose, newest first. */
	readonly periods: readonly FiscalPeriod[];
	/** The end date of the chosen period. */
	readonly chosen: string;
	readonly onChoose: (endsOn: string) => void;
	/** Writes an amount with the symbol of the currency, such as `$145.1B`. */
	readonly format: (value: number) => string;
	readonly currency: string;
}

/**
 * Card 2.2 of the cash flow (DESIGN.md §8 "Financials"): the bridge of one
 * period, from net income to the net change in cash. Each section names its
 * roll-up and its total. A step runs from the running total: `chart-1` when
 * it adds cash, `chart-3` when it takes cash away. A total is a
 * `muted-foreground` bar from zero, and free cash flow a `primary` one. A
 * legend under the bridge names the colors. A derived quarter draws hatched
 * bars and a line under the bridge says why. The select in the header picks
 * the period.
 */
export function CashBridgeCard({
	number,
	bridge,
	periods,
	chosen,
	onChoose,
	format,
	currency,
}: CashBridgeCardProps) {
	const titleId = React.useId();
	const label =
		periods.find(({ endsOn }) => endsOn === chosen)?.label ?? chosen;
	return (
		<Card role="region" aria-labelledby={titleId} className="min-w-0">
			<CardHeader>
				<CardTitle>
					<h2 id={titleId} className="font-serif text-xl font-normal">
						{`${number} Cash Bridge`}
					</h2>
				</CardTitle>
				<CardDescription>
					From net income to the net change in cash · {currency}
				</CardDescription>
				<CardAction>
					<Select
						value={chosen}
						onValueChange={(next) => onChoose(String(next))}
					>
						<SelectTrigger
							aria-label="Period of the bridge"
							className="btn-tactile font-monospace max-md:h-11"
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
				</CardAction>
			</CardHeader>
			<CardContent className="flex flex-col gap-3">
				{bridge === null ? (
					<p className="text-muted-foreground">
						The company file lacks a line of the bridge in {label}.
					</p>
				) : (
					<>
						<BridgeTable bridge={bridge} format={format} labelledBy={titleId} />
						<BridgeLegend />
					</>
				)}
				{bridge?.derived === true && (
					<p className="text-sm text-muted-foreground">
						{label} is a derived quarter: the year to date minus the quarters
						before it. Its bars are hatched.
					</p>
				)}
			</CardContent>
		</Card>
	);
}

/** The rows of the bridge as a table: the line, its bar, and its amount. */
function BridgeTable({
	bridge,
	format,
	labelledBy,
}: {
	bridge: CashBridge;
	format: (value: number) => string;
	labelledBy: string;
}) {
	const span = bridge.high - bridge.low || 1;
	const place = (value: number) => ((value - bridge.low) / span) * 100;
	const row = (one: BridgeRow) => (
		<BridgeBar
			key={one.key}
			row={one}
			derived={bridge.derived}
			format={format}
			place={place}
		/>
	);
	return (
		<table aria-labelledby={labelledBy} className="w-full border-collapse">
			{bridge.sections.map((section) => (
				<tbody key={section.key}>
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
					{section.rows.map(row)}
				</tbody>
			))}
			<tbody className="border-t">{bridge.closing.map(row)}</tbody>
		</table>
	);
}

/** Names the colors of the bridge. */
function BridgeLegend() {
	const entries = [
		["Adds cash", BRIDGE_COLOR.inflow],
		["Takes cash away", BRIDGE_COLOR.outflow],
		["Total", BRIDGE_COLOR.total],
		["Free cash flow", BRIDGE_COLOR.freeCashFlow],
	] as const;
	return (
		<ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
			{entries.map(([name, color]) => (
				<li key={name} className="flex items-center gap-1.5">
					<span
						aria-hidden="true"
						className="size-2.5 rounded-[2px]"
						style={{ background: color }}
					/>
					{name}
				</li>
			))}
		</ul>
	);
}

/** One row of the bridge. The bar is hidden from a screen reader, which reads the amount. */
function BridgeBar({
	row,
	derived,
	format,
	place,
}: {
	row: BridgeRow;
	derived: boolean;
	format: (value: number) => string;
	place: (value: number) => number;
}) {
	const fill = bridgeColor(row);
	const left = place(Math.min(row.from, row.to));
	const width = Math.max(0.5, Math.abs(place(row.to) - place(row.from)));
	return (
		<tr>
			<th
				scope="row"
				className={cn(
					"w-28 py-1.5 pr-3 text-left text-sm font-normal md:w-48",
					row.total && "font-semibold",
					row.tone === "freeCashFlow" && "text-primary",
				)}
			>
				{row.label}
			</th>
			<td aria-hidden="true" className="relative py-1.5">
				<span
					className="absolute inset-y-0 w-px bg-foreground"
					style={{ left: `${place(0)}%` }}
				/>
				<span
					className="relative block h-4 rounded-[2px]"
					style={{
						marginLeft: `${left}%`,
						width: `${width}%`,
						background: derived
							? `repeating-linear-gradient(45deg, ${fill} 0 3px, var(--background) 3px 5px)`
							: fill,
					}}
				/>
			</td>
			<td
				className={cn(
					"w-16 py-1.5 pl-3 text-right font-monospace text-sm md:w-20",
					row.total && "font-semibold",
				)}
			>
				{format(row.value)}
			</td>
		</tr>
	);
}

/** Props for {@link FcfComparisonCard}. */
export interface FcfComparisonCardProps {
	readonly number: string;
	/** The comparisons that the file has data for, in the order of the switch. */
	readonly comparisons: readonly FcfComparison[];
	readonly chosen: ComparisonKey;
	readonly onChoose: (key: ComparisonKey) => void;
	/** The end date of the period whose ratio the card states. */
	readonly period: string;
	readonly caption: string;
}

/**
 * Card 2.3 of the cash flow (DESIGN.md §8 "Financials"): free cash flow set
 * against one other measure, picked in a switch. The card states the ratio of
 * the chosen period in large mono figures, then draws both measures as lines
 * on one axis.
 */
export function FcfComparisonCard({
	number,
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
	return (
		<ChartCard
			number={number}
			title={`Free Cash Flow vs ${comparison.title}`}
			caption={`${comparison.question} · ${caption}`}
			data={comparison.data}
			className="min-w-0"
			chart={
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
					<PeriodLineChart
						periods={comparison.data.periods}
						series={comparison.data.series}
						label={`Free cash flow against ${comparison.label.toLowerCase()}`}
						formatTick={comparison.formatTick}
					/>
				</div>
			}
		/>
	);
}
