import { ChevronRight } from "lucide-react";
import * as React from "react";

import { CardHeading } from "../../../components/company/ChartCard";
import {
	FilterChip,
	FilterChipToggle,
	useFocusAfterRemove,
} from "../../../components/ui/filter-chip";
import { HelpToggle } from "../../../components/ui/help-toggle";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
} from "../../../components/ui/card";
import type { CompanyFile } from "../../../lib/company/companyFile";
import { SOME_CALCULATED } from "../../../lib/company/sourceLines";
import type { PeriodView } from "../../../lib/company/tabs";
import { cn } from "../../../lib/utils";
import {
	type BalanceRatio,
	appliedRatio,
	balanceColumns,
	bandLabelPosition,
	bandLook,
	bandLines,
	type ColumnBlock,
	columnsNote,
	drawsCalculatedValue,
	foldBack,
	lockedHint,
	openWholeParts,
	type OwnsAndOwes,
	type PartsStack,
	partColor,
	partFaded,
	partLeftOut,
	pressRatio,
	type RatioChip,
	type RatioValue,
	ratioChips,
	ratioNote,
	ratioValues,
	type Stack,
	type StackPart,
	toggleOpen,
	type WorkingCapital,
	type WorkingCapitalChip,
	workingCapitalChip,
	type YearChange,
} from "./balanceCards";
import { type BridgeAxis, barSpan, placeOnAxis, withRoom } from "./cashBridge";
import { SaveChartButton } from "./SaveChartButton";

/** Writes a share of a whole as a whole percent, such as `42%`. */
const PERCENT = new Intl.NumberFormat("en-US", {
	style: "percent",
	maximumFractionDigits: 0,
});

/** What both cards of the balance sheet take besides their figures. */
interface BalanceCardProps {
	readonly file: CompanyFile;
	readonly view: PeriodView;
	readonly number: string;
	/** The label of the period that the cards state, such as `FY2026`. */
	readonly period: string;
	/** Writes an amount with the symbol of the currency, such as `$65.2B`. */
	readonly format: (value: number) => string;
	readonly currency: string;
	/** Gets the key of the table row under the pointer, or `null` when the pointer leaves. */
	readonly onLightRow: (row: string | null) => void;
}

/**
 * Card 2.3 of the balance sheet (DESIGN.md §8 "Financials"): what the
 * company owns, and what it owes with its equity, for one period. When both
 * wholes stack, they draw as two columns of one scale, the current parts on
 * top, with the working capital as a band between the current parts. A table
 * under each column states the amount and the share of each part. A whole
 * with a negative part draws its parts side by side against zero and says
 * why. The pointer on a part keeps it in full color, fades the others, and
 * lights its row in the table of card 2.1. A click on a part opens it into
 * its parts, and a click on one of those folds it back. Each open part shows
 * a chip whose × folds it back. The row of a part in the table opens it from
 * the keyboard. The first chip under the columns, the working capital, is
 * on while no ratio applies. A ratio chip keeps the parts of the ratio in
 * full color, hatches the rows of an open part that it leaves out, fades
 * the other parts, and names the ratio between the columns. The quick and
 * the cash ratio count rows of the current assets, so their chips stay
 * locked until the current assets open, and a press on one opens them.
 */
export function OwnsAndOwesCard({
	number,
	period,
	format,
	currency,
	file,
	view,
	onLightRow,
	stacks,
}: BalanceCardProps & { readonly stacks: OwnsAndOwes }) {
	const titleId = React.useId();
	const [lit, setLit] = React.useState<string | null>(null);
	const light = (part: StackPart | null) => {
		setLit(part?.key ?? null);
		onLightRow(part?.row ?? null);
	};
	const [open, setOpen] = React.useState<ReadonlySet<string>>(new Set());
	const fold = (key: string) => setOpen((keys) => foldBack(keys, key));
	const { scopeRef, removing } = useFocusAfterRemove<HTMLDivElement>();
	const toggle = (part: StackPart) => {
		setOpen((keys) => toggleOpen(keys, part));
		// The part under the pointer leaves the column, so its preview ends.
		light(null);
	};
	const [pickedRatio, setRatio] = React.useState<BalanceRatio | null>(null);
	const { owns, owes, workingCapital } = stacks;
	const columns = owns.kind === "parts" && owes.kind === "parts";
	const opened = openWholeParts([owns, owes], open);
	const values = ratioValues(stacks);
	const applied = appliedRatio(pickedRatio, values, open);
	const capitalChip =
		columns && workingCapital !== null
			? workingCapitalChip(workingCapital, applied, format)
			: null;
	const picture = columns ? (
		<BalanceColumns
			owns={owns}
			owes={owes}
			workingCapital={workingCapital}
			applied={applied}
			format={format}
			lit={null}
			onLight={() => {}}
			open={open}
			onToggle={() => {}}
		/>
	) : (
		<div className="flex flex-col gap-6">
			{[owns, owes].map((stack) => (
				<StackBlock
					key={stack.label}
					stack={stack}
					bar={false}
					axis={partAxis([owns, owes].flatMap(partsOf))}
					format={format}
					lit={null}
					onLight={() => {}}
					open={NONE_OPEN}
				/>
			))}
		</div>
	);
	const press = (chip: RatioChip) => {
		const next = pressRatio(chip, open);
		setOpen(next.open);
		setRatio(next.ratio);
	};
	return (
		<Card role="region" aria-labelledby={titleId} className="min-w-0">
			<CardHeader>
				<CardHeading
					id={titleId}
					number={number}
					title="What It Owns and Owes"
				/>
				<CardDescription>Share of the whole · {currency}</CardDescription>
				<CardAction className="flex items-center gap-2 font-monospace text-sm">
					{period}
					{(owns.kind !== "none" || owes.kind !== "none") && (
						<SaveChartButton
							file={file}
							tab="financials"
							statement="balance"
							view={view}
							title="What It Owns and Owes"
							caption={`${period} · ${currency}`}
							period={period}
							note={
								columns
									? [columnsNote(owns, owes, open, format), ratioNote(applied)]
											.filter(Boolean)
											.join(" ") || null
									: null
							}
							chart={picture}
							sources={
								drawsCalculatedValue(stacks, open, applied)
									? SOME_CALCULATED
									: []
							}
						/>
					)}
				</CardAction>
			</CardHeader>
			<CardContent
				ref={scopeRef}
				className="@container/owns flex flex-col gap-6"
			>
				{opened.length > 0 && (
					<ul aria-label="Open parts" className="flex flex-wrap gap-2 py-2">
						{opened.map((part, index) => (
							<li key={part.key}>
								<FilterChip
									label={part.label}
									removeLabel={`Fold ${part.label} back`}
									onRemove={() => {
										removing(index);
										fold(part.key);
									}}
								/>
							</li>
						))}
					</ul>
				)}
				{columns && (
					<BalanceColumns
						owns={owns}
						owes={owes}
						workingCapital={workingCapital}
						applied={applied}
						format={format}
						lit={lit}
						onLight={light}
						open={open}
						onToggle={toggle}
					/>
				)}
				{(values.length > 0 || capitalChip !== null) && (
					<RatioChips
						capitalChip={capitalChip}
						chips={ratioChips(values, applied, open)}
						onPress={press}
						onCapital={() => setRatio(null)}
					/>
				)}
				<div className="grid gap-6 @lg/owns:grid-cols-2">
					{[owns, owes].map((stack) => (
						<StackBlock
							key={stack.label}
							stack={stack}
							bar={!columns}
							format={format}
							lit={lit}
							onLight={light}
							open={open}
							onToggle={toggle}
						/>
					))}
				</div>
			</CardContent>
		</Card>
	);
}

/** No part of a whole is open. */
const NONE_OPEN: ReadonlySet<string> = new Set();

/** The height of the columns of card 2.3: 18rem, so a part of 15% holds two lines of `text-xs`. */
const COLUMN_HEIGHT = "h-72";

/**
 * The two columns of card 2.3 on one scale: the assets, and the liabilities
 * and the equity. The band between them spans from the end of the current
 * liabilities to the end of the current assets, and names the working
 * capital. A band too short for its stripes draws as one rule. With a ratio
 * on, the parts outside it fade, the rows it leaves out draw hatched, and
 * the label names the ratio instead. A screen reader
 * reads the band and the tables, not the blocks.
 */
function BalanceColumns({
	owns,
	owes,
	workingCapital,
	applied,
	format,
	lit,
	onLight,
	open,
	onToggle,
}: {
	owns: PartsStack;
	owes: PartsStack;
	workingCapital: WorkingCapital | null;
	applied: RatioValue | null;
	format: (value: number) => string;
	lit: string | null;
	onLight: (part: StackPart | null) => void;
	open: ReadonlySet<string>;
	onToggle: (part: StackPart) => void;
}) {
	const layout = balanceColumns(owns, owes, open);
	const band = layout.band;
	const look = band === null ? null : bandLook(band);
	const ratio = applied?.ratio ?? null;
	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: the hover only previews a part. The table rows below hold the same amounts for every reader.
		<div
			className="grid grid-cols-[1fr_6.5rem_1fr] gap-x-2 gap-y-2"
			onMouseLeave={() => onLight(null)}
		>
			<p aria-hidden="true" className="text-sm text-muted-foreground">
				Assets
			</p>
			<span />
			<p aria-hidden="true" className="text-sm text-muted-foreground">
				Liabilities and Equity
			</p>
			<Column
				blocks={layout.owns}
				ratio={ratio}
				format={format}
				lit={lit}
				onLight={onLight}
				onToggle={onToggle}
			/>
			{/* biome-ignore lint/a11y/noStaticElementInteractions: the pointer between the columns ends the preview of a part. */}
			<div
				className={cn("relative", COLUMN_HEIGHT)}
				onMouseEnter={() => onLight(null)}
			>
				{band && look && workingCapital && (
					<>
						<span
							aria-hidden="true"
							data-part="working-capital"
							className={cn("absolute inset-x-0", look.className)}
							style={look.style}
						/>
						<p
							className="absolute inset-x-0 text-center text-xs leading-snug"
							data-part="working-capital-label"
							style={bandLabelPosition(band)}
						>
							{bandLines(workingCapital, applied, format).map((line) => (
								<span key={line.text} className={cn("block", line.className)}>
									{line.text}
								</span>
							))}
						</p>
					</>
				)}
			</div>
			<Column
				blocks={layout.owes}
				ratio={ratio}
				format={format}
				lit={lit}
				onLight={onLight}
				onToggle={onToggle}
			/>
		</div>
	);
}

/**
 * One column of card 2.3: its parts from the top, each as tall as its share
 * of the scale. A click on a part that opens, or on a child, toggles it. The
 * keyboard path is the table under the column.
 */
function Column({
	blocks,
	ratio,
	format,
	lit,
	onLight,
	onToggle,
}: {
	blocks: readonly ColumnBlock[];
	ratio: BalanceRatio | null;
	format: (value: number) => string;
	lit: string | null;
	onLight: (part: StackPart | null) => void;
	onToggle: (part: StackPart) => void;
}) {
	return (
		<div
			aria-hidden="true"
			data-part="column"
			className={cn("relative", COLUMN_HEIGHT)}
		>
			{blocks.map(({ part, top, height, label }) => (
				// biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: the pointer previews and opens a part. The table rows below hold the same amounts and open the same parts from the keyboard.
				<div
					key={part.key}
					data-part="block"
					data-key={part.key}
					className={cn(
						"absolute inset-x-0 overflow-hidden rounded-[2px] border-b-2 border-card px-2 transition-[opacity,filter] duration-150 animate-in fade-in",
						label === "small"
							? "pt-0.5 text-[10px] leading-[10px]"
							: "py-1 text-xs",
						"text-foreground",
						(part.parent !== null || part.children.length > 0) &&
							"cursor-pointer active:brightness-90",
						partFaded(part, lit, ratio) && "opacity-40 grayscale",
						partLeftOut(part, lit, ratio) && "bg-hatch",
					)}
					style={{
						top: `${top * 100}%`,
						height: `${height * 100}%`,
						backgroundColor: partColor(part),
					}}
					onMouseEnter={() => onLight(part)}
					onClick={() => onToggle(part)}
				>
					{label !== "none" && (
						<span className="block truncate">{part.label}</span>
					)}
					{label === "full" && (
						<span className="block font-monospace">{format(part.value)}</span>
					)}
				</div>
			))}
		</div>
	);
}

/**
 * The chips under the columns of card 2.3. The first chip states the
 * working capital and is on while no ratio applies. A press on it turns the
 * ratio off, and a press while it is on keeps it on, so one chip is on at a
 * time. Each other chip states its ratio and turns it on or off. A locked chip draws dim and dashed, and a line
 * under the chips, which describes each locked chip, says that a press opens
 * the current assets. A line names the formula of the chip that is on, and
 * a "?" opens one sentence on what it tells.
 */
function RatioChips({
	capitalChip,
	chips,
	onPress,
	onCapital,
}: {
	capitalChip: WorkingCapitalChip | null;
	chips: readonly RatioChip[];
	onPress: (chip: RatioChip) => void;
	onCapital: () => void;
}) {
	const on =
		chips.find(({ state }) => state === "on") ??
		(capitalChip?.on ? capitalChip : undefined);
	const hint = lockedHint(chips);
	const hintId = React.useId();
	return (
		<div className="flex flex-col gap-2">
			<ul aria-label="Measures" className="flex flex-wrap gap-2">
				{capitalChip && (
					<li>
						<FilterChipToggle
							label={capitalChip.name}
							value={capitalChip.value}
							pressed={capitalChip.on}
							onPressedChange={onCapital}
							className="btn-tactile"
						/>
					</li>
				)}
				{chips.map((chip) => (
					<li key={chip.ratio}>
						<FilterChipToggle
							label={chip.name}
							value={chip.value}
							pressed={chip.state === "on"}
							onPressedChange={() => onPress(chip)}
							data-state={chip.state}
							aria-describedby={chip.state === "locked" ? hintId : undefined}
							className="btn-tactile data-[state=locked]:border-dashed data-[state=locked]:opacity-60"
						/>
					</li>
				))}
			</ul>
			{hint && (
				<p id={hintId} className="text-xs text-muted-foreground">
					{hint}
				</p>
			)}
			{on && <RatioFormula key={on.name} chip={on} />}
		</div>
	);
}

/** The formula of the chip that is on, and a "?" that opens one sentence on what it tells. */
function RatioFormula({
	chip,
}: {
	chip: Pick<RatioChip, "name" | "formula" | "explains">;
}) {
	const explainerId = React.useId();
	const [explains, setExplains] = React.useState(false);
	return (
		<div className="flex flex-col gap-2 animate-in fade-in">
			<p className="flex items-center gap-2 text-left text-sm text-muted-foreground">
				{chip.formula}
				<HelpToggle
					open={explains}
					aria-label={`What the ${chip.name.toLowerCase()} tells`}
					aria-controls={explainerId}
					onClick={() => setExplains(!explains)}
				/>
			</p>
			<div
				id={explainerId}
				className={cn(
					"grid transition-[grid-template-rows] duration-200 ease-out",
					explains ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
				)}
			>
				<div className="overflow-hidden" inert={!explains}>
					<p className="max-w-[65ch] rounded-lg border border-border bg-accent px-3.5 py-3 text-sm text-foreground">
						{chip.explains}
					</p>
				</div>
			</div>
		</div>
	);
}

/** Returns the parts that a whole draws, or none for a whole without a bar. */
function partsOf(stack: Stack): readonly StackPart[] {
	return stack.kind === "none" ? [] : stack.parts;
}

/**
 * One whole of card 2.3: its name and total, its bar when `bar` is set, and
 * the table of its parts. A whole with a part below zero draws a bar per part
 * instead, against one zero line. With `axis`, each whole does.
 */
function StackBlock({
	stack,
	bar,
	axis = null,
	format,
	lit,
	onLight,
	open,
	onToggle,
}: {
	stack: Stack;
	bar: boolean;
	/** The axis on which each part draws its own bar, so two wholes can share one scale. */
	axis?: BridgeAxis | null;
	format: (value: number) => string;
	lit: string | null;
	onLight: (part: StackPart | null) => void;
	open: ReadonlySet<string>;
	/** Opens or folds the parts of a part. Without it, the row is plain text. */
	onToggle?: (part: StackPart) => void;
}) {
	if (stack.kind === "none") {
		return (
			<div className="flex flex-col gap-2">
				<p className="text-sm font-medium">{stack.label}</p>
				<p className="text-sm text-muted-foreground">{stack.reason}</p>
			</div>
		);
	}
	const sideBySide = stack.kind === "sideBySide";
	const rowAxis = axis ?? (sideBySide ? partAxis(stack.parts) : null);
	return (
		<div className="@container/parts flex flex-col gap-2">
			<div className="flex items-baseline justify-between text-sm">
				<span className="font-medium">{stack.label}</span>
				<span className="font-monospace">{format(stack.total)}</span>
			</div>
			{sideBySide ? (
				<p className="text-sm text-muted-foreground">{stack.reason}</p>
			) : (
				bar && (
					<div
						aria-hidden="true"
						data-part="stack"
						className="flex h-9 gap-0.5"
					>
						{stack.parts.map((part) => (
							<span
								key={part.key}
								className="rounded-[2px]"
								style={{
									flex: `${part.value} 1 0`,
									background: partColor(part),
								}}
							/>
						))}
					</div>
				)
			)}
			<table
				aria-label={stack.label}
				className="w-full text-sm"
				onMouseLeave={() => onLight(null)}
			>
				<tbody>
					{stack.parts.flatMap((part) => [
						<PartRow
							key={part.key}
							part={part}
							format={format}
							lit={lit}
							onLight={onLight}
							open={open.has(part.key)}
							onToggle={onToggle}
							bar={rowAxis}
						/>,
						...(open.has(part.key)
							? part.children.map((child) => (
									<PartRow
										key={child.key}
										part={child}
										format={format}
										lit={lit}
										onLight={onLight}
										open={false}
										onToggle={onToggle}
										bar={null}
									/>
								))
							: []),
					])}
				</tbody>
			</table>
		</div>
	);
}

/**
 * One row of the table of card 2.3: the swatch and the name of a part, its
 * amount, and its share of the whole. A part that opens names itself in a
 * button with `aria-expanded`, which is the keyboard path to open it. A child
 * sits indented under its part.
 */
function PartRow({
	part,
	format,
	lit,
	onLight,
	open,
	onToggle,
	bar,
}: {
	part: StackPart;
	format: (value: number) => string;
	lit: string | null;
	onLight: (part: StackPart | null) => void;
	open: boolean;
	/** Opens or folds the parts of a part. Without it, the row is plain text. */
	onToggle?: (part: StackPart) => void;
	bar: BridgeAxis | null;
}) {
	const name = (
		<span className="flex items-center gap-2">
			<span
				aria-hidden="true"
				className="size-2.5 shrink-0 rounded-[2px]"
				style={{ background: partColor(part) }}
			/>
			{part.label}
		</span>
	);
	return (
		<tr
			className={cn(
				"transition-colors hover:bg-accent",
				lit === part.key && "bg-accent",
			)}
			onMouseEnter={() => onLight(part)}
		>
			<th
				scope="row"
				className={cn(
					"py-1 text-left font-normal",
					part.parent === null ? "pl-1" : "pl-6",
				)}
			>
				{part.children.length > 0 && onToggle !== undefined ? (
					<button
						type="button"
						aria-expanded={open}
						className="flex cursor-pointer items-center gap-1 rounded-sm text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
						onClick={() => onToggle(part)}
					>
						{name}
						<ChevronRight
							aria-hidden="true"
							className={cn(
								"size-3.5 text-muted-foreground transition-transform duration-150",
								open && "rotate-90",
							)}
						/>
					</button>
				) : (
					name
				)}
			</th>
			{bar !== null && (
				<PartBar value={part.value} axis={bar} color={partColor(part)} />
			)}
			<td className="py-1 pl-2 text-right font-monospace">
				{format(part.value)}
			</td>
			<td className="w-14 py-1 pr-1 text-right font-monospace text-muted-foreground">
				{PERCENT.format(part.share)}
			</td>
		</tr>
	);
}

/** Returns the axis from the lowest to the highest value of the parts, zero included. */
function partAxis(parts: readonly StackPart[]): BridgeAxis {
	const values = parts.map(({ value }) => value);
	return withRoom({
		low: Math.min(0, ...values),
		high: Math.max(0, ...values),
	});
}

/** What the bar of one part takes: its value, the axis of its whole, and its color. */
interface PartBarProps {
	readonly value: number;
	readonly axis: BridgeAxis;
	readonly color: string;
}

/** The bar of one part against the zero line of its whole. A screen reader skips it. */
function PartBar({ value, axis, color }: PartBarProps) {
	const { left, width } = barSpan({ from: 0, to: value }, axis);
	return (
		<td aria-hidden="true" className="relative w-1/6 py-1 @lg/parts:w-2/5">
			<span
				className="absolute inset-y-0 w-px bg-foreground"
				style={{ left: `${placeOnAxis(0, axis)}%` }}
			/>
			<span
				data-part="side-by-side"
				className="relative block h-4 rounded-[2px]"
				style={{
					marginLeft: `${left}%`,
					width: `${width}%`,
					background: color,
				}}
			/>
		</td>
	);
}

/**
 * Card 2.4 of the balance sheet (DESIGN.md §8 "Financials"): the change of
 * seven lines against the same period a year before. Each change is a bar
 * from a center line, in `chart-1` when the line grew and `chart-3` when it
 * shrank, on one scale for the card. A missing change draws no bar and
 * reads "—". The line under the pointer lights its row in the table of
 * card 2.1.
 */
export function ChangeInAYearCard({
	number,
	period,
	format,
	currency,
	file,
	view,
	onLightRow,
	changes,
}: BalanceCardProps & { readonly changes: readonly YearChange[] }) {
	const titleId = React.useId();
	const table = (onLight: (row: string | null) => void) => (
		<ChangeTable
			changes={changes}
			format={format}
			labelledBy={titleId}
			onLightRow={onLight}
		/>
	);
	return (
		<Card role="region" aria-labelledby={titleId} className="min-w-0">
			<CardHeader>
				<CardHeading id={titleId} number={number} title="Change in a Year" />
				<CardDescription>
					{period} against a year before · {currency}
				</CardDescription>
				{changes.some(({ change }) => change !== null) && (
					<CardAction>
						<SaveChartButton
							file={file}
							tab="financials"
							statement="balance"
							view={view}
							title="Change in a Year"
							caption={`${period} against a year before · ${currency}`}
							period={period}
							chart={table(() => {})}
							sources={[{ filings: null, isCalculated: true }]}
						/>
					</CardAction>
				)}
			</CardHeader>
			<CardContent>
				{changes.length === 0 ? (
					<p className="text-muted-foreground">
						The company file holds no period a year before {period}.
					</p>
				) : (
					table(onLightRow)
				)}
			</CardContent>
		</Card>
	);
}

/** The bars of card 2.4, on one scale. */
function ChangeTable({
	changes,
	format,
	labelledBy,
	onLightRow,
}: {
	changes: readonly YearChange[];
	format: (value: number) => string;
	/** The id of the element that names the table. */
	labelledBy: string;
	onLightRow: (row: string | null) => void;
}) {
	const largest = Math.max(
		...changes.map(({ change }) => Math.abs(change ?? 0)),
		0,
	);
	return (
		<div className="@container/change">
			<table
				aria-labelledby={labelledBy}
				className="w-full text-sm"
				onMouseLeave={() => onLightRow(null)}
			>
				<tbody>
					{changes.map((row) => (
						<ChangeRow
							key={row.key}
							row={row}
							largest={largest}
							format={format}
							onLight={() => onLightRow(row.row)}
						/>
					))}
				</tbody>
			</table>
		</div>
	);
}

/** One line of card 2.4. A screen reader skips the bar and reads the signed amount. */
function ChangeRow({
	row,
	largest,
	format,
	onLight,
}: {
	row: YearChange;
	largest: number;
	format: (value: number) => string;
	onLight: () => void;
}) {
	const { change } = row;
	const { left, width } = change
		? barSpan({ from: 0, to: change }, { low: -largest, high: largest })
		: { left: 50, width: 0 };
	return (
		<tr className="hover:bg-accent" onMouseEnter={onLight}>
			<th
				scope="row"
				className="w-32 py-2 pl-1 pr-3 text-left font-normal @md/change:w-52"
			>
				{row.label}
			</th>
			<td aria-hidden="true" className="relative py-2">
				<span className="absolute inset-y-1 left-1/2 w-px bg-foreground" />
				{change !== null && (
					<span
						data-part="change"
						className={cn(
							"relative block h-4 rounded-[2px]",
							change >= 0 ? "bg-chart-1" : "bg-chart-3",
						)}
						style={{
							marginLeft: `${left}%`,
							width: `${width}%`,
						}}
					/>
				)}
			</td>
			<td className="w-20 py-2 pr-1 text-right font-monospace">
				{change === null ? "—" : `${change > 0 ? "+" : ""}${format(change)}`}
			</td>
		</tr>
	);
}
