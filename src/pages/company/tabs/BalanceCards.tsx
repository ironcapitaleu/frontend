import * as React from "react";

import { CardHeading } from "../../../components/company/ChartCard";
import { seriesColor } from "../../../components/company/periodChart";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
} from "../../../components/ui/card";
import { cn } from "../../../lib/utils";
import type { OwnsAndOwes, Stack, StackPart, YearChange } from "./balanceCards";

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
 * company owns, and what it owes with its equity, for one period. Each whole
 * is one bar of at most five parts in `chart-1` to `chart-5`, and a table
 * under it states the amount and the share of each part. A whole with a
 * negative part draws its parts side by side against zero and says why. The
 * row of a part under the pointer lights its row in the table of card 2.1.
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
			<CardContent className="flex flex-col gap-6">
				{[stacks.owns, stacks.owes].map((stack) => (
					<StackBlock
						key={stack.label}
						stack={stack}
						format={format}
						onLightRow={onLightRow}
					/>
				))}
			</CardContent>
		</Card>
	);
}

/**
 * One whole of card 2.3: its name and total, its bar, and the table of its
 * parts. A whole with a part below zero draws a bar per part instead, against
 * one zero line.
 */
function StackBlock({
	stack,
	format,
	onLightRow,
}: {
	stack: Stack;
	format: (value: number) => string;
	onLightRow: (row: string | null) => void;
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
				<div aria-hidden="true" data-part="stack" className="flex h-9 gap-0.5">
					{stack.parts.map((part, index) => (
						<span
							key={part.key}
							className="rounded-[2px]"
							style={{
								flex: `${part.value} 1 0`,
								background: seriesColor(index),
							}}
						/>
					))}
				</div>
			)}
			<table
				aria-label={stack.label}
				className="w-full text-sm"
				onMouseLeave={() => onLightRow(null)}
			>
				<tbody>
					{stack.parts.map((part, index) => (
						<tr
							key={part.key}
							className="hover:bg-accent"
							onMouseEnter={() => onLightRow(part.row)}
						>
							<th scope="row" className="py-1 pl-1 text-left font-normal">
								<span className="flex items-center gap-2">
									<span
										aria-hidden="true"
										className="size-2.5 shrink-0 rounded-[2px]"
										style={{ background: seriesColor(index) }}
									/>
									{part.label}
								</span>
							</th>
							{sideBySide && (
								<PartBar
									value={part.value}
									axis={axis}
									color={seriesColor(index)}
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
