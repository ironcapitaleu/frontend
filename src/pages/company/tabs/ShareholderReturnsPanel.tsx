import * as React from "react";

import { ChartCard } from "../../../components/company/ChartCard";
import { PeriodBarChart } from "../../../components/company/PeriodBarChart";
import { PeriodLineChart } from "../../../components/company/PeriodLineChart";
import { formatInUnit } from "../../../components/company/format";
import { formatPercentTick } from "./chartSeries";
import type { TabPanelProps } from "./index";
import {
	type CashReturnedCard,
	type ShareCountCard,
	shareholderReturnsCards,
} from "./shareholderReturnsCards";

/** A fall in shares draws in `positive`, a rise in `negative`. */
const CHANGE_COLORS = { below: "var(--positive)", above: "var(--negative)" };
/** Repurchases draw in `positive`, stock-based compensation in `negative`. */
const RETURN_COLORS = ["var(--positive)", "var(--negative)"];

/**
 * The panel of Shareholder returns (DESIGN.md §8 "Shareholder Returns"):
 * card 4.1 across the full width, then cards 4.2 and 4.3 in two columns on a
 * desktop. Below 1024 px the cards stack in the order of their numbers.
 */
export function ShareholderReturnsPanel({ file }: TabPanelProps) {
	const cards = React.useMemo(() => shareholderReturnsCards(file), [file]);
	const { repurchasesVsCompensation: returns } = cards;
	return (
		<div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
			<ShareCount card={cards.shareCount} />
			<ChartCard
				number={returns.number}
				title={returns.title}
				caption={returns.caption}
				data={returns.data}
				className="min-w-0"
				chart={
					<PeriodLineChart
						periods={returns.data.periods}
						series={returns.data.series}
						label={returns.label}
						colors={RETURN_COLORS}
						tintsGap
						readout
					/>
				}
			/>
			<CashReturned card={cards.cashReturned} />
		</div>
	);
}

/**
 * Card 4.1: the shares outstanding as bars from zero, the latest in
 * `primary`, over the change against the quarter before. A hover on a change
 * lights its quarter and the quarter before it in the bars above.
 */
function ShareCount({ card }: { card: ShareCountCard }) {
	const [lit, setLit] = React.useState<readonly string[] | null>(null);
	const ends = card.changes.periods.map(({ end }) => end);
	const light = (end: string | null) => {
		const at = end === null ? -1 : ends.indexOf(end);
		setLit(at < 1 ? null : [ends[at - 1], ends[at]]);
	};
	return (
		<ChartCard
			number={card.number}
			title={card.title}
			caption={card.caption}
			data={card.data}
			className="min-w-0 lg:col-span-2"
			chart={
				<div className="flex flex-col gap-2">
					<PeriodBarChart
						periods={card.levels.periods}
						series={card.levels.series}
						label={card.label}
						emphasizeLatest
						lit={lit}
					/>
					<p className="text-xs text-muted-foreground">
						Change against the quarter before
					</p>
					<PeriodBarChart
						periods={card.changes.periods}
						series={card.changes.series}
						label={`Change in shares outstanding against the quarter before, ${card.caption}`}
						formatTick={formatPercentTick}
						signColors={CHANGE_COLORS}
						onLight={light}
						short
					/>
				</div>
			}
		/>
	);
}

/**
 * Card 4.3: the share of free cash flow returned in the latest year, in large
 * mono figures, over free cash flow and cash returned as two lines.
 */
function CashReturned({ card }: { card: CashReturnedCard }) {
	return (
		<ChartCard
			number={card.number}
			title={card.title}
			caption={card.caption}
			data={card.data}
			className="min-w-0"
			chart={
				<div className="flex flex-col gap-4">
					<p className="flex flex-wrap items-baseline gap-x-3 border-y py-2 text-left">
						<span className="font-monospace text-3xl">
							{card.ratio === null ? "—" : formatInUnit(card.ratio, "percent")}
						</span>
						<span className="text-muted-foreground">
							{["of free cash flow returned", card.ratioPeriod]
								.filter((part) => part !== "")
								.join(" · ")}
						</span>
					</p>
					<PeriodLineChart
						periods={card.data.periods}
						series={card.data.series}
						label={card.label}
					/>
				</div>
			}
		/>
	);
}
