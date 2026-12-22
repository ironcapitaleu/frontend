import * as React from "react";

import { Button } from "@/components/ui/button";
import { markName } from "@/lib/feedback/marks";
import { cn } from "@/lib/utils";
import { ChartCard } from "../../../components/company/ChartCard";
import { barBoxes, barStyle } from "../../../components/company/MiniBarChart";
import { PeriodTooltip } from "../../../components/company/PeriodTooltip";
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

/** What card 5.6 counts, under its "?". */
const FILED_SHARES_TEXT =
	"Each row is one count from the balance sheet or the notes of the 10-K, with no adjustment for splits. A company can file a class alone and again together with another class, so the rows can count the same share twice. The card calculates no sum. Shares held by the company are treasury shares: issued, bought back, and not cancelled.";

/**
 * Card 5.6 (DESIGN.md §8 "Capital Structure"): one row per filed share count,
 * under the kind of its shares. A row draws small bars on its own scale, one
 * per fiscal year, and gives the value at the chosen year and its change on
 * the year before. The bar of the chosen year is full and the others fade. A
 * group with many rows folds the smaller ones behind "Show N more".
 */
export function FiledSharesCard({ card }: { card: FiledSharesCardData }) {
	return (
		<ChartCard
			number="5.6"
			title="Shares by Kind and Class"
			caption="As filed, at each fiscal year end · each row has its own scale · classes can overlap, so the card gives no sum"
			explainer={FILED_SHARES_TEXT}
			data={card.data}
			note={card.note}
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
									{label.replace("FY20", "FY")}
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
					className="min-h-11 px-0 print:hidden"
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
	const { boxes, zero } = barBoxes(row.values);
	return (
		<li className={cn(ROW_COLUMNS, "border-b border-border py-2.5")}>
			<span className="text-sm">{row.name}</span>
			<ol className={cn(BARS_CELL, "relative h-11")}>
				{row.values.map((value, index) => {
					const { label, endsOn } = card.periods[index];
					const text = value === null ? "no value" : FULL_COUNT.format(value);
					return (
						<li
							key={endsOn}
							className="relative h-full flex-1"
							onPointerEnter={() => setHovered(index)}
							onPointerLeave={() => setHovered(null)}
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
									style={{ ...barStyle(boxes[index]), backgroundColor: color }}
								/>
							)}
							<span className="sr-only">{`${label}: ${text}`}</span>
							{hovered === index && (
								<PeriodTooltip
									aria-hidden="true"
									className={cn(
										"pointer-events-none absolute bottom-full z-10 mb-1 w-max",
										index < row.values.length / 2 ? "left-0" : "right-0",
									)}
									period={toChartPeriod(card.periods[index])}
									rows={[
										{
											key: row.key,
											name: row.name,
											color,
											text: value === null ? null : text,
											derived: false,
											faded: false,
										},
									]}
								/>
							)}
						</li>
					);
				})}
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
