import * as React from "react";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { CardHeading } from "../../../components/company/ChartCard";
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
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
} from "../../../components/ui/card";
import type { CompanyFile } from "../../../lib/company/companyFile";
import { SOME_CALCULATED } from "../../../lib/company/sourceLines";
import { BridgeTable } from "./CashFlowCards";
import { formatPercentTick } from "./chartSeries";
import { ChartFactsCard, FactsCard } from "./FactsCard";
import type { TabPanelProps } from "./index";
import { SaveChartButton } from "./SaveChartButton";
import { latestYearStart, shareBridge, shareBridgeAxis } from "./shareBridge";
import {
	noTotalReason,
	type ShareChoice,
	shareChoices,
	TOTAL_KEY,
} from "./shareChoices";
import {
	type CashReturnedCard,
	type ShareBridgeCard,
	type ShareCountCard,
	shareholderReturnsCards,
	signed,
} from "./shareholderReturnsCards";
import { shareFacts } from "./shareFacts";
import {
	bridgeRowColor,
	CHANGE_COLORS,
	describeChange,
	describeRow,
	type RangeChange,
	rangeChange,
	signColor,
} from "./shareRange";
import { useSettled } from "./useSettled";

/** Repurchases draw in `positive`, stock-based compensation in `negative`. */
const RETURN_COLORS = ["var(--positive)", "var(--negative)"];

/**
 * The panel of Shareholder returns (DESIGN.md §8 "Shareholder Returns"):
 * cards 4.1 and 4.2 across the full width, then cards 4.3 and 4.4 in two
 * columns on a desktop. Below 1024 px the cards stack in the order of their
 * numbers. The range that the reader picks on card 4.1 sets the periods of
 * card 4.2. When the company files no total for the latest quarter or year, the reader
 * picks one class on card 4.1, and both cards count it.
 */
export function ShareholderReturnsPanel({ file }: TabPanelProps) {
	const choices = React.useMemo(() => shareChoices(file), [file]);
	const [picked, setPicked] = React.useState<string | null>(null);
	const choice = choices?.find(({ key }) => key === picked) ?? choices?.[0];
	const cards = React.useMemo(
		() => shareholderReturnsCards(file, choice),
		[file, choice],
	);
	const [range, setRange] = React.useState<PeriodRange | null>(null);
	const bridge = React.useRef<HTMLDivElement>(null);
	const keepers = React.useMemo(() => [bridge], []);
	const { repurchasesVsCompensation: returns } = cards;
	const returnLines = (readout: boolean) => (
		<PeriodLineChart
			periods={returns.data.periods}
			series={returns.data.series}
			label={returns.label}
			colors={RETURN_COLORS}
			tintsGap
			readout={readout}
		/>
	);
	return (
		<div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
			<ShareCount
				card={cards.shareCount}
				file={file}
				choice={choice}
				range={range}
				onRange={setRange}
				keepRangeOn={keepers}
				picker={
					choices &&
					choice && (
						<ClassPicker
							choices={choices}
							reason={noTotalReason(file)}
							value={choice.key}
							onChange={(key) => {
								setPicked(key);
								setRange(null);
							}}
						/>
					)
				}
			/>
			<ShareBridge
				ref={bridge}
				file={file}
				card={cards.shareBridge}
				range={range}
			/>
			<FactsCard
				card={{ ...returns, form: "lines" }}
				file={file}
				tab="shareholderReturns"
				view="annual"
				picture={returnLines(false)}
				chart={() => returnLines(true)}
			/>
			<CashReturned card={cards.cashReturned} file={file} />
		</div>
	);
}

/**
 * Card 4.1: the common shares outstanding as bars from zero, the latest in
 * `primary`, over the change against the quarter before, or against the year
 * before for a company without quarters. A hover on a change lights its period
 * and the period before it in the bars above. A drag
 * across the shares picks a range: a readout above the bars states its
 * change, and the changes outside it fade. Only the "Facts" button opens the
 * filed facts.
 */
function ShareCount({
	card,
	file,
	choice,
	range,
	onRange,
	keepRangeOn,
	picker,
}: {
	card: ShareCountCard;
	file: CompanyFile;
	/** The count that the reader picked, or `undefined` when the company files a total for the latest quarter or year. */
	choice: ShareChoice | undefined;
	range: PeriodRange | null;
	onRange: (range: PeriodRange | null) => void;
	/** Card 4.2, where a click keeps the range. */
	keepRangeOn: readonly React.RefObject<HTMLElement | null>[];
	/** The switch between the classes, when the company files no total for the latest quarter or year. */
	picker: React.ReactNode;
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
		<ChartFactsCard
			card={{
				...card,
				data: card.levels,
				tableSeries: card.changes.series,
			}}
			picture={
				<PeriodBarChart
					periods={card.levels.periods}
					series={card.levels.series}
					label={card.label}
					emphasizeLatest
				/>
			}
			pictureTitle={
				choice === undefined || choice.key === TOTAL_KEY
					? card.title
					: `${card.title} of ${choice.name}`
			}
			opensOnBarClick={false}
			file={file}
			tab="shareholderReturns"
			factsOf={(known, _, end) => shareFacts(file, known, end, choice)}
			className="lg:col-span-2"
			chart={() => (
				<div className="flex flex-col gap-2">
					{picker}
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
					<p className="text-xs text-muted-foreground">{card.changeTitle}</p>
					<PeriodBarChart
						periods={card.changes.periods}
						series={card.changes.series}
						label={card.changeLabel}
						formatTick={formatPercentTick}
						signColors={CHANGE_COLORS}
						onLight={light}
						lit={slots && ends.slice(slots.first + 1, slots.last + 1)}
						short
					/>
				</div>
			)}
		/>
	);
}

/**
 * The switch between the classes of common shares on card 4.1. One class is
 * always pressed. The row of buttons wraps, and a long class name wraps inside
 * its button. A single class gets a line of text and no button.
 */
function ClassPicker({
	choices,
	reason,
	value,
	onChange,
}: {
	choices: readonly ShareChoice[];
	/** Says why the card counts a class, such as `The company files no total for the latest quarter`. */
	reason: string;
	/** The key of the pressed class. */
	value: string;
	onChange: (key: string) => void;
}) {
	if (choices.length === 1) {
		return (
			<p className="pb-2 text-left text-sm text-muted-foreground">
				{`${reason}, so the card shows its one class, ${choices[0].name}.`}
			</p>
		);
	}
	return (
		<div className="flex flex-col gap-2 pb-2">
			<p className="text-left text-sm text-muted-foreground">
				{`${reason}, so the card shows one class at a time.`}
			</p>
			<ToggleGroup
				aria-label="Class of shares"
				variant="outline"
				size="sm"
				spacing={2}
				className="flex-wrap"
				value={[value]}
				onValueChange={(next) => {
					if (next[0] !== undefined) onChange(next[0]);
				}}
			>
				{choices.map(({ key, name }) => (
					<ToggleGroupItem
						key={key}
						value={key}
						className="btn-tactile h-auto min-h-7 max-w-full shrink py-1 text-left whitespace-normal wrap-anywhere max-md:min-h-11"
					>
						{name}
					</ToggleGroupItem>
				))}
			</ToggleGroup>
		</div>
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
					<span className="font-sans-serif text-3xl tabular-nums">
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
function ShareBridge({
	ref,
	file,
	card,
	range,
}: {
	/** The card, where a click keeps the range of card 4.1. */
	ref: React.Ref<HTMLDivElement>;
	file: CompanyFile;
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
		picked && picked.first >= 0 ? picked.first : latestYearStart(counts);
	const last = picked && picked.last >= 0 ? picked.last : counts.length - 1;
	const bridge = shareBridge(counts, first, last, card.spacing);
	if (bridge === null) return null;
	const years = `${counts[first].period.label} to ${counts[last].period.label}`;
	const caption = `${years} · ${card.unit}`;
	const table = (
		<BridgeTable
			bridge={bridge}
			format={(value) => formatInUnit(value, "shares")}
			labelledBy={titleId}
			axis={shareBridgeAxis(bridge)}
			colorOf={bridgeRowColor}
			describe={describeRow}
		/>
	);
	return (
		<Card
			ref={ref}
			role="region"
			aria-labelledby={titleId}
			className="min-w-0 lg:col-span-2"
		>
			<CardHeader>
				<CardHeading id={titleId} number={card.number} title={card.title} />
				<CardDescription>{caption}</CardDescription>
				<CardAction>
					<SaveChartButton
						file={file}
						tab="shareholderReturns"
						title={card.title}
						caption={caption}
						period={card.unit === "shares" ? years : `${card.unit} ${years}`}
						chart={table}
						sources={SOME_CALCULATED}
					/>
				</CardAction>
			</CardHeader>
			<CardContent>{table}</CardContent>
		</Card>
	);
}

/**
 * Card 4.4: the share of free cash flow returned in the latest year, in large
 * mono figures, over free cash flow and cash returned as two lines. The "Facts"
 * button opens the filed facts of each value of the lines.
 */
function CashReturned({
	card,
	file,
}: {
	card: CashReturnedCard;
	file: CompanyFile;
}) {
	const lines = (
		<PeriodLineChart
			periods={card.data.periods}
			series={card.data.series}
			label={card.label}
		/>
	);
	return (
		<FactsCard
			card={{ ...card, form: "lines" }}
			file={file}
			tab="shareholderReturns"
			view="annual"
			picture={lines}
			chart={() => (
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
					{lines}
				</div>
			)}
		/>
	);
}
