import * as React from "react";

import { CardHeading } from "../../../components/company/ChartCard";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
} from "../../../components/ui/card";
import { cn } from "../../../lib/utils";
import type {
	OwnsAndOwes,
	Stack,
	StackPart,
	WorkingCapital,
	YearChange,
} from "./balanceCards";

/** Writes a share of a whole as a whole percent, such as `42%`. */
const PERCENT = new Intl.NumberFormat("en-US", {
	style: "percent",
	maximumFractionDigits: 0,
});

/** What both cards of the balance sheet take besides their figures. */
interface BalanceCardProps {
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
 * lights its row in the table of card 2.1.
 */
export function OwnsAndOwesCard({
	number,
	period,
	format,
	currency,
	onLightRow,
	stacks,
}: BalanceCardProps & { readonly stacks: OwnsAndOwes }) {
	const titleId = React.useId();
	const [lit, setLit] = React.useState<string | null>(null);
	const light = (part: StackPart | null) => {
		setLit(part?.key ?? null);
		onLightRow(part?.row ?? null);
	};
	const { owns, owes } = stacks;
	const columns = owns.kind === "parts" && owes.kind === "parts";
	return (
		<Card role="region" aria-labelledby={titleId} className="min-w-0">
			<CardHeader>
				<CardHeading
					id={titleId}
					number={number}
					title="What It Owns and Owes"
				/>
				<CardDescription>Share of the whole · {currency}</CardDescription>
				<CardAction className="font-monospace text-sm">{period}</CardAction>
			</CardHeader>
			<CardContent className="@container/owns flex flex-col gap-6">
				{columns && (
					<BalanceColumns
						owns={owns}
						owes={owes}
						workingCapital={stacks.workingCapital}
						format={format}
						lit={lit}
						onLight={light}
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
						/>
					))}
				</div>
			</CardContent>
		</Card>
	);
}

/** The height of the columns of card 2.3, as a Tailwind class. */
const COLUMN_HEIGHT = "h-72";

/** A part of card 2.3 is tall enough for its name and amount from this share of the column. */
const LABEL_SHARE = 0.14;

/**
 * The two columns of card 2.3 on one scale: the assets, and the liabilities
 * and the equity. The band between them spans from the end of the current
 * liabilities to the end of the current assets, and names the working
 * capital and the current ratio. A screen reader reads the band and the
 * tables, not the blocks.
 */
function BalanceColumns({
	owns,
	owes,
	workingCapital,
	format,
	lit,
	onLight,
}: {
	owns: Extract<Stack, { kind: "parts" }>;
	owes: Extract<Stack, { kind: "parts" }>;
	workingCapital: WorkingCapital | null;
	format: (value: number) => string;
	lit: string | null;
	onLight: (part: StackPart | null) => void;
}) {
	const scale = Math.max(owns.total, owes.total);
	const share = (value: number) => value / scale;
	const currentAssets = owns.parts.find(({ key }) => key === "current");
	const currentLiabilities = owes.parts.find(
		({ key }) => key === "currentLiabilities",
	);
	const band =
		workingCapital !== null &&
		currentAssets !== undefined &&
		currentLiabilities !== undefined
			? {
					top: share(Math.min(currentAssets.value, currentLiabilities.value)),
					bottom: share(
						Math.max(currentAssets.value, currentLiabilities.value),
					),
				}
			: null;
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
				Liabilities and equity
			</p>
			<Column
				parts={owns.parts}
				share={share}
				format={format}
				lit={lit}
				onLight={onLight}
			/>
			<div className={cn("relative", COLUMN_HEIGHT)}>
				{band && workingCapital && (
					<>
						<span
							aria-hidden="true"
							data-part="working-capital"
							className="absolute inset-x-0 border-y border-foreground bg-stripe"
							style={{
								top: `${band.top * 100}%`,
								height: `${(band.bottom - band.top) * 100}%`,
							}}
						/>
						<p
							className="absolute inset-x-0 text-center text-xs leading-snug"
							style={{ top: `calc(${band.bottom * 100}% + 0.25rem)` }}
						>
							<span className="block text-muted-foreground">
								Working capital
							</span>
							<span className="block font-monospace">
								{format(workingCapital.value)}
							</span>
							{workingCapital.ratio !== null && (
								<span className="block font-monospace text-muted-foreground">
									{RATIO.format(workingCapital.ratio)}× current
								</span>
							)}
						</p>
					</>
				)}
			</div>
			<Column
				parts={owes.parts}
				share={share}
				format={format}
				lit={lit}
				onLight={onLight}
			/>
		</div>
	);
}

/** Writes the current ratio with two decimals, such as `1.23`. */
const RATIO = new Intl.NumberFormat("en-US", {
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});

/** One column of card 2.3: its parts from the top, each as tall as its share of the scale. */
function Column({
	parts,
	share,
	format,
	lit,
	onLight,
}: {
	parts: readonly StackPart[];
	share: (value: number) => number;
	format: (value: number) => string;
	lit: string | null;
	onLight: (part: StackPart | null) => void;
}) {
	let top = 0;
	return (
		<div
			aria-hidden="true"
			data-part="column"
			className={cn("relative", COLUMN_HEIGHT)}
		>
			{parts.map((part) => {
				const height = share(part.value);
				const block = (
					// biome-ignore lint/a11y/noStaticElementInteractions: the hover only previews a part. The table rows below hold the same amounts for every reader.
					<div
						key={part.key}
						data-part="block"
						data-key={part.key}
						className={cn(
							"absolute inset-x-0 overflow-hidden rounded-[2px] border-b-2 border-card px-2 py-1 text-xs transition-opacity duration-150",
							fullColor(part.key)
								? "text-primary-foreground"
								: "text-foreground",
							lit !== null && lit !== part.key && "opacity-40",
						)}
						style={{
							top: `${top * 100}%`,
							height: `${height * 100}%`,
							background: partColor(part.key),
						}}
						onMouseEnter={() => onLight(part)}
					>
						{height >= LABEL_SHARE && (
							<>
								<span className="block truncate">{part.label}</span>
								<span className="block font-monospace">
									{format(part.value)}
								</span>
							</>
						)}
					</div>
				);
				top += height;
				return block;
			})}
		</div>
	);
}

/** The hue of each part of card 2.3: the assets in `chart-3`, the liabilities in `chart-1`, the equity in `chart-2`. */
const PART_HUES: Readonly<Record<string, string>> = {
	current: "--chart-3",
	nonCurrent: "--chart-3",
	assets: "--chart-3",
	currentLiabilities: "--chart-1",
	nonCurrentLiabilities: "--chart-1",
	liabilities: "--chart-1",
	equity: "--chart-2",
	otherClaims: "--chart-5",
};

/** `true` for the parts in full color: the current parts, which the working capital compares. */
function fullColor(key: string): boolean {
	return key === "current" || key === "currentLiabilities";
}

/** The fill of a part: full color for a current part, a tint of 45% color and 55% card for the others. */
function partColor(key: string): string {
	const hue = `var(${PART_HUES[key] ?? "--chart-5"})`;
	return fullColor(key) ? hue : `color-mix(in oklab, ${hue} 45%, var(--card))`;
}

/**
 * One whole of card 2.3: its name and total, its bar when `bar` is set, and
 * the table of its parts. A whole with a part below zero draws a bar per part
 * instead, against one zero line.
 */
function StackBlock({
	stack,
	bar,
	format,
	lit,
	onLight,
}: {
	stack: Stack;
	bar: boolean;
	format: (value: number) => string;
	lit: string | null;
	onLight: (part: StackPart | null) => void;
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
	const axis = partAxis(stack.parts);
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
									background: partColor(part.key),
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
					{stack.parts.map((part) => (
						<tr
							key={part.key}
							className={cn(
								"transition-colors hover:bg-accent",
								lit === part.key && "bg-accent",
							)}
							onMouseEnter={() => onLight(part)}
						>
							<th scope="row" className="py-1 pl-1 text-left font-normal">
								<span className="flex items-center gap-2">
									<span
										aria-hidden="true"
										className="size-2.5 shrink-0 rounded-[2px]"
										style={{ background: partColor(part.key) }}
									/>
									{part.label}
								</span>
							</th>
							{sideBySide && (
								<PartBar
									value={part.value}
									axis={axis}
									color={partColor(part.key)}
								/>
							)}
							<td className="py-1 pl-2 text-right font-monospace">
								{format(part.value)}
							</td>
							<td className="w-14 py-1 pr-1 text-right font-monospace text-muted-foreground">
								{PERCENT.format(part.share)}
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}

/** The lowest and the highest value of the parts, zero included. */
interface PartAxis {
	readonly low: number;
	readonly high: number;
}

function partAxis(parts: readonly StackPart[]): PartAxis {
	const values = parts.map(({ value }) => value);
	return { low: Math.min(0, ...values), high: Math.max(0, ...values) };
}

/** What the bar of one part takes: its value, the axis of its whole, and its color. */
interface PartBarProps {
	readonly value: number;
	readonly axis: PartAxis;
	readonly color: string;
}

/** The bar of one part against the zero line of its whole. A screen reader skips it. */
function PartBar({ value, axis, color }: PartBarProps) {
	const span = axis.high - axis.low || 1;
	const zero = (-axis.low / span) * 100;
	const left = ((Math.min(0, value) - axis.low) / span) * 100;
	return (
		<td aria-hidden="true" className="relative w-1/6 py-1 @lg/parts:w-2/5">
			<span
				className="absolute inset-y-0 w-px bg-foreground"
				style={{ left: `${zero}%` }}
			/>
			<span
				data-part="side-by-side"
				className="relative block h-4 rounded-[2px]"
				style={{
					marginLeft: `${left}%`,
					width: `${Math.max((Math.abs(value) / span) * 100, 0.5)}%`,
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
	onLightRow,
	changes,
}: BalanceCardProps & { readonly changes: readonly YearChange[] }) {
	const titleId = React.useId();
	const largest = Math.max(
		...changes.map(({ change }) => Math.abs(change ?? 0)),
		0,
	);
	return (
		<Card role="region" aria-labelledby={titleId} className="min-w-0">
			<CardHeader>
				<CardHeading id={titleId} number={number} title="Change in a Year" />
				<CardDescription>
					{period} against a year before · {currency}
				</CardDescription>
			</CardHeader>
			<CardContent>
				{changes.length === 0 ? (
					<p className="text-muted-foreground">
						The company file holds no period a year before {period}.
					</p>
				) : (
					<table
						aria-labelledby={titleId}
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
				)}
			</CardContent>
		</Card>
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
	const width =
		change === null || largest === 0 ? 0 : (Math.abs(change) / largest) * 50;
	return (
		<tr className="hover:bg-accent" onMouseEnter={onLight}>
			<th
				scope="row"
				className="w-32 py-2 pl-1 pr-3 text-left font-normal md:w-52"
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
							marginLeft: change >= 0 ? "50%" : `${50 - width}%`,
							width: `${Math.max(width, change === 0 ? 0 : 0.5)}%`,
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
