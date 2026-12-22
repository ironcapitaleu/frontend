import * as React from "react";

import { Button } from "@/components/ui/button";
import { markName } from "@/lib/feedback/marks";
import { cn } from "@/lib/utils";
import { ChartCard } from "../../../components/company/ChartCard";
import { barBoxes } from "../../../components/company/MiniBarChart";
import { PeriodTooltip } from "../../../components/company/PeriodTooltip";
import {
	axisLabelText,
	RAISED_NOTE,
} from "../../../components/company/periodChart";
import { MISSING, MISSING_INK } from "../../../components/screener/format";
import { FULL_COUNT, toChartPeriod } from "./chartSeries";
import type {
	FiledShareGroup,
	FiledShareRow,
	FiledSharesCardData,
} from "./filedShares";
import { SHORT_COUNT } from "./shareClasses";

/** The columns of a row: the name, the bars, and the value. On a phone the bars take their own line. */
const ROW_COLUMNS =
	"grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,2fr)_minmax(0,1fr)]";

/** Places the bars and their years: under the name on a phone, and in the middle column above it. */
const BARS_CELL =
	"order-last col-span-2 flex gap-1 sm:order-none sm:col-span-1";

/** The height of the bars of a row, in px. */
const PLOT_HEIGHT = 44;

/** The least height of a count that is not zero, in px. A zero draws 1 px, so it never looks larger. */
const LEAST_HEIGHT = 3;

/** What card 5.6 counts, under its "?". */
const FILED_SHARES_TEXT =
	"Each row is one count from the 10-K, with no adjustment for splits. A company can file a class alone and again together with another class, so the rows can count the same share twice. The card calculates no sum. Shares held by the company are treasury shares: issued, bought back, and not cancelled.";

/**
 * Card 5.6 (DESIGN.md §8 "Capital Structure"): one row per filed share count,
 * under the kind of its shares. A row draws small bars on its own scale, one
 * per fiscal year. A line says when a small count draws taller than its value. A row gives the value at the chosen year and its change on
 * the year before. The bar of the chosen year is full and the others fade. A
 * group with many rows folds the smaller ones behind "Show N more".
 */
export function FiledSharesCard({ card }: { card: FiledSharesCardData }) {
	const raised = card.groups.some(({ rows, rest }) =>
		[...rows, ...rest].some(({ values }) => hasRaisedBar(values)),
	);
	const notes = [card.note, raised ? RAISED_NOTE : null].filter(Boolean);
	return (
		<ChartCard
			number="5.6"
			title="Shares by Kind and Class"
			caption="As filed, at each fiscal year end · each row has its own scale · classes can overlap, so the card gives no sum"
			explainer={FILED_SHARES_TEXT}
			data={card.data}
			note={notes.length > 0 ? notes.join(" ") : null}
			className="min-w-0 lg:col-span-2"
			chart={
				<div className="flex flex-col gap-6">
					<div
						aria-hidden="true"
						className={cn(
							ROW_COLUMNS,
							"-mb-4 font-monospace text-xs text-muted-foreground",
						)}
					>
						<span className="hidden sm:block" />
						<div className={BARS_CELL}>
							{card.periods.map(({ label, endsOn }) => (
								<span key={endsOn} className="flex-1 text-center">
									{axisLabelText(label)}
								</span>
							))}
						</div>
						<span className="hidden text-right sm:block">
							{card.chosenLabel}
						</span>
					</div>
					{card.groups.map((group) => (
						<ShareGroup key={group.key} group={group} card={card} />
					))}
				</div>
			}
		/>
	);
}

function ShareGroup({
	group,
	card,
}: {
	group: FiledShareGroup;
	card: FiledSharesCardData;
}) {
	const titleId = React.useId();
	const listId = React.useId();
	const [open, setOpen] = React.useState(false);
	const rows = open ? [...group.rows, ...group.rest] : group.rows;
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
					<ShareRow key={row.key} row={row} color={group.color} card={card} />
				))}
			</ul>
			{group.rest.length > 0 && (
				<Button
					variant="link"
					className="btn-tactile min-h-11 px-0 print:hidden"
					aria-expanded={open}
					aria-controls={listId}
					onClick={() => setOpen(!open)}
				>
					{open ? "Show fewer" : `Show ${group.rest.length} more`}
				</Button>
			)}
		</section>
	);
}

function ShareRow({
	row,
	color,
	card,
}: {
	row: FiledShareRow;
	color: string;
	card: FiledSharesCardData;
}) {
	const [hovered, setHovered] = React.useState<number | null>(null);
	const plot = React.useRef<HTMLOListElement>(null);
	const isOpen = hovered !== null;
	React.useEffect(() => {
		if (!isOpen) return;
		const closeOnEscape = (event: KeyboardEvent) => {
			if (event.key === "Escape") setHovered(null);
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
						<li
							key={endsOn}
							className="relative h-full flex-1"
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

/** Returns `true` when a count that is not zero draws at {@link LEAST_HEIGHT}, taller than its value. */
function hasRaisedBar(values: FiledShareRow["values"]): boolean {
	const known = values.filter((value) => value !== null);
	const span = Math.max(0, ...known) - Math.min(0, ...known);
	return known.some(
		(value) =>
			value !== 0 && (Math.abs(value) / span) * PLOT_HEIGHT < LEAST_HEIGHT,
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
