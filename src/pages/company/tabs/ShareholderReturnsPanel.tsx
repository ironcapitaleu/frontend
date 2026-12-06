import * as React from "react";

import { CardHeading, ChartCard } from "../../../components/company/ChartCard";
import { PeriodBarChart } from "../../../components/company/PeriodBarChart";
import { PeriodLineChart } from "../../../components/company/PeriodLineChart";
import { formatInUnit } from "../../../components/company/format";
import {
	type PeriodRange,
	rangeSlots,
} from "../../../components/company/periodRange";
import { formatSignedRatio } from "../../../components/screener/format";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
} from "../../../components/ui/card";
import { BridgeTable } from "./CashFlowCards";
import { formatPercentTick } from "./chartSeries";
import type { TabPanelProps } from "./index";
import { LATEST_QUARTERS, shareBridge, shareBridgeAxis } from "./shareBridge";
import {
	type CashReturnedCard,
	type ShareBridgeCard,
	type ShareCountCard,
	shareholderReturnsCards,
	signed,
} from "./shareholderReturnsCards";
import {
	bridgeRowColor,
	CHANGE_COLORS,
	describeChange,
	describeRow,
	type RangeChange,
	rangeChange,
	signColor,
} from "./shareRange";

/** How long the range rests before a screen reader hears its change, in ms. */
const SETTLE_MS = 600;

/** Repurchases draw in `positive`, stock-based compensation in `negative`. */
const RETURN_COLORS = ["var(--positive)", "var(--negative)"];

/**
 * The panel of Shareholder returns (DESIGN.md §8 "Shareholder Returns"):
 * cards 4.1 and 4.2 across the full width, then cards 4.3 and 4.4 in two
 * columns on a desktop. Below 1024 px the cards stack in the order of their
 * numbers. The range that the reader picks on card 4.1 sets the quarters of
 * card 4.2.
 */
export function ShareholderReturnsPanel({ file }: TabPanelProps) {
	const cards = React.useMemo(() => shareholderReturnsCards(file), [file]);
	const [range, setRange] = React.useState<PeriodRange | null>(null);
	const bridge = React.useRef<HTMLDivElement>(null);
	const keepers = React.useMemo(() => [bridge], []);
	const { repurchasesVsCompensation: returns } = cards;
	return (
		<div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
			<ShareCount
				card={cards.shareCount}
				range={range}
				onRange={setRange}
				keepRangeOn={keepers}
			/>
			<ShareBridge ref={bridge} card={cards.shareBridge} range={range} />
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
 * lights its quarter and the quarter before it in the bars above. A drag
 * across the shares picks a range: a readout above the bars states its
 * change, and the changes outside it fade.
 */
function ShareCount({
	card,
	range,
	onRange,
	keepRangeOn,
}: {
	card: ShareCountCard;
	range: PeriodRange | null;
	onRange: (range: PeriodRange | null) => void;
	/** Card 4.2, where a click keeps the range. */
	keepRangeOn: readonly React.RefObject<HTMLElement | null>[];
}) {
	const [lit, setLit] = React.useState<readonly string[] | null>(null);
	const ends = card.changes.periods.map(({ end }) => end);
	const light = (end: string | null) => {
		const at = end === null ? -1 : ends.indexOf(end);
		setLit(at < 1 ? null : [ends[at - 1], ends[at]]);
	};
	const slots = rangeSlots(card.levels.periods, range);
	const change = slots && rangeChange(card, slots.first, slots.last);
	return (
		<ChartCard
			number={card.number}
			title={card.title}
			caption={card.caption}
			data={card.data}
			className="min-w-0 lg:col-span-2"
			chart={
				<div className="flex flex-col gap-2">
					<RangeReadout card={card} change={change} />
					<PeriodBarChart
						periods={card.levels.periods}
						series={card.levels.series}
						label={card.label}
						emphasizeLatest
						lit={lit}
						range={range}
						rangeColor={change ? signColor(change.shares) : undefined}
						onRange={onRange}
						keepRangeOn={keepRangeOn}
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
						lit={slots && ends.slice(slots.first + 1, slots.last + 1)}
						short
					/>
				</div>
			}
		/>
	);
}

/**
 * The line above the shares of card 4.1. With a picked range it states the
 * change in percent and in shares, in the color of its sign, and the range.
 * Without one it states the latest count. A screen reader hears the change
 * once the range rests, not at each step of a drag.
 */
function RangeReadout({
	card,
	change,
}: {
	card: ShareCountCard;
	change: RangeChange | null;
}) {
	const [series] = card.levels.series;
	const latest = card.levels.periods.length - 1;
	const count = series?.points[latest]?.value ?? null;
	const heard = useSettled(change === null ? "" : describeChange(change));
	return (
		<p className="flex max-w-none flex-wrap items-baseline gap-x-3 border-y py-2 text-left">
			<span aria-live="polite" className="sr-only">
				{heard}
			</span>
			{change === null ? (
				<>
					<span className="font-monospace text-3xl">
						{count === null ? "—" : formatInUnit(count, "shares")}
					</span>
					<span className="text-muted-foreground">
						{card.levels.periods[latest]?.label}
					</span>
				</>
			) : (
				<>
					<span
						className="font-monospace text-3xl"
						style={{ color: signColor(change.shares) }}
					>
						{change.ratio === null ? "—" : formatSignedRatio(change.ratio)}
					</span>
					<span
						className="font-monospace"
						style={{ color: signColor(change.shares) }}
					>
						{`${signed(formatInUnit(change.shares, "shares"))} shares`}
					</span>
					<span className="text-muted-foreground">
						{`${change.from} → ${change.to}`}
					</span>
				</>
			)}
		</p>
	);
}

/**
 * Card 4.2: the share count bridge over the range picked on card 4.1, or over
 * the latest year without one. It starts at the first count, steps by each
 * change, and ends at the last count. A count takes `chart-1`. A fall takes
 * `positive` and a rise `negative`, as in the changes of card 4.1.
 */
/** Returns `text` once it has stayed the same for {@link SETTLE_MS}. */
function useSettled(text: string): string {
	const [settled, setSettled] = React.useState(text);
	React.useEffect(() => {
		const timer = setTimeout(() => setSettled(text), SETTLE_MS);
		return () => clearTimeout(timer);
	}, [text]);
	return settled;
}

function ShareBridge({
	ref,
	card,
	range,
}: {
	/** The card, where a click keeps the range of card 4.1. */
	ref: React.Ref<HTMLDivElement>;
	card: ShareBridgeCard;
	range: PeriodRange | null;
}) {
	const titleId = React.useId();
	const { counts } = card;
	const picked = range && {
		first: counts.findIndex(({ period }) => period.endsOn === range.from),
		last: counts.findIndex(({ period }) => period.endsOn === range.to),
	};
	const first =
		picked && picked.first >= 0
			? picked.first
			: Math.max(0, counts.length - 1 - LATEST_QUARTERS);
	const last = picked && picked.last >= 0 ? picked.last : counts.length - 1;
	const bridge = shareBridge(counts, first, last);
	if (bridge === null) return null;
	return (
		<Card
			ref={ref}
			role="region"
			aria-labelledby={titleId}
			className="min-w-0 lg:col-span-2"
		>
			<CardHeader>
				<CardHeading id={titleId} number={card.number} title={card.title} />
				<CardDescription>
					{`${counts[first].period.label} to ${counts[last].period.label} · shares`}
				</CardDescription>
			</CardHeader>
			<CardContent>
				<BridgeTable
					bridge={bridge}
					format={(value) => formatInUnit(value, "shares")}
					labelledBy={titleId}
					axis={shareBridgeAxis(bridge)}
					colorOf={bridgeRowColor}
					describe={describeRow}
				/>
			</CardContent>
		</Card>
	);
}

/**
 * Card 4.4: the share of free cash flow returned in the latest year, in large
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
