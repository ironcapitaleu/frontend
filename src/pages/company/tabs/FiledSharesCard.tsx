import * as React from "react";

import { Button } from "@/components/ui/button";
import { markName } from "@/lib/feedback/marks";
import { cn } from "@/lib/utils";
import { TALL_BUTTON } from "../../../components/company/cardControls";
import { CardNote, ChartCard } from "../../../components/company/ChartCard";
import { barBoxes } from "../../../components/company/MiniBarChart";
import { PeriodTooltip } from "../../../components/company/PeriodTooltip";
import {
	axisLabelText,
	RAISED_NOTE,
} from "../../../components/company/periodChart";
import { MISSING, MISSING_INK } from "../../../components/screener/format";
import type {
	CompanyFile,
	CompanyOrigins,
} from "../../../lib/company/companyFile";
import { FULL_COUNT, toChartPeriod } from "./chartSeries";
import { chartSources } from "./chartSources";
import type {
	FiledShareGroup,
	FiledShareRow,
	FiledSharesCardData,
} from "./filedShares";
import { SaveChartButton } from "./SaveChartButton";
import { SHORT_COUNT } from "./shareClasses";
import { filedShareFacts } from "./shareFacts";
import { useFactsSheet } from "./useFactsSheet";

/** The columns of a row: the name, the bars, and the value. On a phone the bars take their own line. */
const ROW_COLUMNS =
	"grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 @lg/shares:grid-cols-[minmax(0,1.5fr)_minmax(0,2fr)_minmax(0,1fr)]";

/** Places the bars and their years: under the name on a phone, and in the middle column above it. */
const BARS_CELL =
	"order-last col-span-2 flex gap-1 @lg/shares:order-none @lg/shares:col-span-1";

/** The height of the bars of a row, in px. */
const PLOT_HEIGHT = 44;

/** The least height of a count that is not zero, in px. A zero draws 1 px, so it never looks larger. */
const LEAST_HEIGHT = 3;

/** Says in the picture of card 5.6 why it gives no sum. On the page, the caption says it. */
const OVERLAP_NOTE = "Classes can overlap, so the card gives no sum.";

/** What card 5.6 counts, under its "?". */
const FILED_SHARES_TEXT =
	"Each row is one count from the annual report, with no adjustment for splits. A company can file a class alone and again together with another class, so the rows can count the same share twice. The card calculates no sum. Shares held by the company are treasury shares: issued, bought back, and not cancelled.";

/**
 * Card 5.6 (DESIGN.md §8 "Capital Structure"): one row per filed share count,
 * under the kind of its shares. A row draws small bars on its own scale, one
 * per fiscal year. A row gives the value at the chosen year and its change on
 * the year before. The bar of the chosen year is full and the others fade. A
 * line says when a small count draws taller than its value. A group with many
 * rows folds the smaller ones behind "Show N more". A click or a tap on a bar opens
 * the filed fact of its value. The "Facts" button opens the first row with a
 * value at the chosen year. If no row has one, the button opens the latest value
 * of the first row. The selects of the view reach every row and year.
 */
export function FiledSharesCard({
	card,
	file,
}: {
	card: FiledSharesCardData;
	file: CompanyFile;
}) {
	const [open, setOpen] = React.useState<ReadonlySet<string>>(new Set());
	const groups = card.groups.map((group) => ({
		group,
		isOpen: open.has(group.key),
		rows: open.has(group.key) ? [...group.rows, ...group.rest] : group.rows,
	}));
	const toggle = (key: string) =>
		setOpen((before) => {
			const after = new Set(before);
			if (!after.delete(key)) after.add(key);
			return after;
		});
	const figures = card.groups.flatMap(({ key, rows, rest }) =>
		[...rows, ...rest].map((row) => ({ ...row, key: `${key}-${row.key}` })),
	);
	const factsOf = (
		known: CompanyOrigins,
		{ count, found }: FiledShareRow,
		end: string,
	) => {
		const value = found.find((one) => one?.endsOn === end) ?? null;
		return value && filedShareFacts(file, known, count, value);
	};
	const { show, sheet } = useFactsSheet({
		file,
		factsOf,
		figures,
		names: card.data.series.map(({ key, name }) => ({ key, label: name })),
		periods: card.periods
			.filter((_, index) => figures.some(({ found }) => found[index] !== null))
			.map(({ endsOn, label }) => ({ key: endsOn, label }))
			.reverse(),
	});
	const openFacts = () => {
		const { key, found } =
			figures.find(({ value }) => value !== null) ?? figures[0];
		const value =
			found[card.chosen] ?? [...found].reverse().find((one) => one !== null);
		if (value) show(key, value.endsOn);
	};
	const shownKeys = new Set(
		groups.flatMap(({ group, rows }) =>
			rows.map((row) => `${group.key}-${row.key}`),
		),
	);
	// The picture of the card is not `live`: it has no control and no hint to click.
	const drawRows = (live: boolean) => (
		<div className="@container/shares flex flex-col gap-6">
			<div
				aria-hidden="true"
				className={cn(
					ROW_COLUMNS,
					"-mb-4 font-monospace text-xs text-muted-foreground",
				)}
			>
				<span className="hidden @lg/shares:block" />
				<div className={BARS_CELL}>
					{card.periods.map(({ label, endsOn }) => (
						<span key={endsOn} className="flex-1 text-center">
							{axisLabelText(label)}
						</span>
					))}
				</div>
				<span className="hidden text-right @lg/shares:block">
					{card.chosenLabel}
				</span>
			</div>
			{groups.map(({ group, rows, isOpen }) => (
				<ShareGroup
					key={group.key}
					group={group}
					rows={rows}
					isOpen={isOpen}
					onToggle={live ? () => toggle(group.key) : undefined}
					onBarClick={(row, end) => show(`${group.key}-${row.key}`, end)}
					card={card}
				/>
			))}
			{live && (
				<CardNote
					note={
						<span className="print:hidden">
							Click or tap a bar to see the filed facts behind its value.
						</span>
					}
				/>
			)}
			<CardNote
				note={groups.some(({ rows }) => rows.some(hasRaisedBar)) && RAISED_NOTE}
			/>
		</div>
	);
	return (
		<>
			<ChartCard
				number="5.6"
				title="Shares by Kind and Class"
				caption="As filed, at each fiscal year end · each row has its own scale · classes can overlap, so the card gives no sum"
				explainer={FILED_SHARES_TEXT}
				data={card.data}
				note={card.note}
				className="min-w-0 lg:col-span-2"
				actions={
					<>
						<Button
							variant="outline"
							size="sm"
							className={cn("btn-tactile print:hidden", TALL_BUTTON)}
							aria-haspopup="dialog"
							onClick={openFacts}
						>
							Facts
						</Button>
						<SaveChartButton
							file={file}
							tab="capitalStructure"
							title="Shares by Kind and Class"
							caption="As filed, at each fiscal year end · each row has its own scale"
							period={card.chosenLabel}
							note={[OVERLAP_NOTE, card.note].filter(Boolean).join(" ")}
							chart={drawRows(false)}
							sources={(known) =>
								chartSources(
									file,
									{
										periods: card.periods.map(({ endsOn }) => ({
											end: endsOn,
										})),
										series: figures
											.filter(({ key }) => shownKeys.has(key))
											.map(({ key, values }) => ({
												key,
												points: values.map((value) => ({ value })),
											})),
									},
									(key, end) => {
										const row = figures.find((one) => one.key === key);
										return row ? factsOf(known, row, end) : null;
									},
								)
							}
						/>
					</>
				}
				chart={drawRows(true)}
			/>
			{sheet}
		</>
	);
}

function ShareGroup({
	group,
	rows,
	isOpen,
	onToggle,
	onBarClick,
	card,
}: {
	group: FiledShareGroup;
	/** The rows that show: all of them when `isOpen`. */
	rows: readonly FiledShareRow[];
	isOpen: boolean;
	/** Opens or folds the group. Without it, a line counts the rows that do not show. */
	onToggle?: () => void;
	/** Runs on a click on the bar of `row` at the fiscal year that ends on `end`. */
	onBarClick: (row: FiledShareRow, end: string) => void;
	card: FiledSharesCardData;
}) {
	const titleId = React.useId();
	const listId = React.useId();
	return (
		<section aria-labelledby={titleId}>
			<h3
				id={titleId}
				className="flex flex-wrap items-baseline gap-x-2 border-b border-border pb-2 font-sans text-sm font-semibold"
			>
				<span
					aria-hidden="true"
					className="size-2.5 rounded-[2px]"
					style={{ backgroundColor: group.color }}
				/>
				{group.title}{" "}
				<span className="font-normal text-muted-foreground">
					{group.detail}
				</span>
			</h3>
			<ul id={listId}>
				{rows.map((row) => (
					<ShareRow
						key={row.key}
						row={row}
						color={group.color}
						card={card}
						onBarClick={(end) => onBarClick(row, end)}
					/>
				))}
			</ul>
			{group.rest.length > 0 && !isOpen && onToggle === undefined && (
				<p className="pt-2 text-sm text-muted-foreground">
					{`${group.rest.length} more not shown`}
				</p>
			)}
			{group.rest.length > 0 && onToggle !== undefined && (
				<Button
					variant="link"
					className="btn-tactile min-h-11 px-0 print:hidden"
					aria-expanded={isOpen}
					aria-controls={listId}
					onClick={onToggle}
				>
					{isOpen ? "Show fewer" : `Show ${group.rest.length} more`}
				</Button>
			)}
		</section>
	);
}

function ShareRow({
	row,
	color,
	card,
	onBarClick,
}: {
	row: FiledShareRow;
	color: string;
	card: FiledSharesCardData;
	/** Runs on a click on the bar of the fiscal year that ends on `end`. */
	onBarClick: (end: string) => void;
}) {
	const [hovered, setHovered] = React.useState<number | null>(null);
	const plot = React.useRef<HTMLOListElement>(null);
	const isOpen = hovered !== null;
	React.useEffect(() => {
		if (!isOpen) return;
		const closeOnEscape = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			// The tooltip uses the key, so it does not also leave a paused feedback mode.
			event.preventDefault();
			setHovered(null);
		};
		const closeOnTapOutside = (event: PointerEvent) => {
			if (!plot.current?.contains(event.target as Node)) setHovered(null);
		};
		document.addEventListener("keydown", closeOnEscape);
		document.addEventListener("pointerdown", closeOnTapOutside);
		return () => {
			document.removeEventListener("keydown", closeOnEscape);
			document.removeEventListener("pointerdown", closeOnTapOutside);
		};
	}, [isOpen]);
	const { boxes, zero } = barBoxes(row.values);
	return (
		<li className={cn(ROW_COLUMNS, "border-b border-border py-2.5")}>
			<span className="text-sm">{row.name}</span>
			<ol
				ref={plot}
				className={cn(BARS_CELL, "relative")}
				style={{ height: PLOT_HEIGHT }}
			>
				{row.values.map((value, index) => {
					const { label, endsOn } = card.periods[index];
					const text = value === null ? "no value" : FULL_COUNT.format(value);
					return (
						// biome-ignore lint/a11y/useKeyWithClickEvents: The "Facts" button and the selects of its view reach each value from the keyboard.
						<li
							key={endsOn}
							className={cn(
								"relative h-full flex-1",
								value !== null && "cursor-pointer",
							)}
							onClick={() => value !== null && onBarClick(endsOn)}
							onPointerEnter={() => setHovered(index)}
							onPointerLeave={(event) => {
								// A finger that lifts also leaves, and the tooltip then stays.
								if (event.pointerType !== "touch") setHovered(null);
							}}
							{...markName(text, `${row.name}, ${label}`)}
						>
							{value !== null && (
								<span
									data-slot="filed-share-bar"
									className={cn(
										"absolute inset-x-0 mx-auto max-w-6",
										value < 0 ? "rounded-b-[2px]" : "rounded-t-[2px]",
										index !== card.chosen && hovered !== index && "opacity-55",
									)}
									style={{
										...rowBarStyle(value, boxes[index].height, zero),
										backgroundColor: color,
									}}
								/>
							)}
							<span className="sr-only">{`${label}: ${text}`}</span>
						</li>
					);
				})}
				{hovered !== null && (
					<li
						aria-hidden="true"
						className="pointer-events-none absolute bottom-full z-10 mb-1 w-max max-w-full"
						style={tooltipPlace(hovered, row.values.length)}
					>
						<PeriodTooltip
							period={toChartPeriod(card.periods[hovered])}
							rows={[
								{
									key: row.key,
									name: row.name,
									color,
									text:
										row.values[hovered] === null
											? null
											: FULL_COUNT.format(row.values[hovered]),
									derived: false,
									faded: false,
								},
							]}
						/>
					</li>
				)}
				<li
					aria-hidden="true"
					className="pointer-events-none absolute inset-x-0 h-px bg-muted-foreground/50"
					style={{ top: `${zero}%` }}
				/>
			</ol>
			<div className="text-right">
				<div
					className={cn(
						"font-monospace text-lg font-medium",
						row.value === null && MISSING_INK,
					)}
				>
					{row.value === null ? MISSING : SHORT_COUNT.format(row.value)}
				</div>
				<div className="text-sm text-muted-foreground">{row.note}</div>
			</div>
		</li>
	);
}

/** Returns `true` when a bar of the row draws taller than its value, at {@link LEAST_HEIGHT}. */
function hasRaisedBar({ values }: FiledShareRow): boolean {
	return barBoxes(values).boxes.some(
		({ height }) => height > 0 && (height / 100) * PLOT_HEIGHT < LEAST_HEIGHT,
	);
}

/**
 * Returns the `top` and `height` style of the bar of `value`, which is
 * `percent` of the plot tall. `zero` is the place of the zero line in percent.
 */
function rowBarStyle(
	value: number,
	percent: number,
	zero: number,
): React.CSSProperties {
	const height = value === 0 ? "1px" : `max(${percent}%, ${LEAST_HEIGHT}px)`;
	return { top: value < 0 ? `${zero}%` : `calc(${zero}% - ${height})`, height };
}

/**
 * Returns the place of the tooltip of the bar at `index` of `count` bars. The
 * tooltip moves from the left edge of the plot at the first bar to the right
 * edge at the last, so it never leaves the plot.
 */
function tooltipPlace(index: number, count: number): React.CSSProperties {
	const share = count === 1 ? 50 : (index / (count - 1)) * 100;
	return { left: `${share}%`, transform: `translateX(-${share}%)` };
}
