import type * as React from "react";
import { useId } from "react";

import type { Series } from "@/lib/company/types";
import { cn } from "@/lib/utils";
import { MISSING, MISSING_INK } from "../screener/format";
import { type BarBox, barBoxes } from "./barBoxes";
import { SourceTrigger } from "./SourceCard";

/** The chart draws at most this many years, the latest ones. */
const MAX_YEARS = 10;

/** Props for {@link MiniBarChart}. */
interface MiniBarChartProps
	extends Omit<React.ComponentProps<"figure">, "children"> {
	/** One point for each fiscal year, oldest first. */
	series: Series;
	/** Writes a known value in the unit of the series, such as `$212.0B`. */
	formatValue: (value: number) => string;
}

/** How one year draws. */
interface MiniBar {
	/** A React key built from the index and the year, since a year can repeat. */
	readonly key: string;
	/** The year as the page prints it, such as `FY2026`. */
	readonly year: string;
	/** `null` when the point is missing or its value is not a finite number. */
	readonly value: number | null;
	/** The top edge of the bar, from 0 to 100 percent of the plot height. */
	readonly top: number;
	/** The height of the bar, from 0 to 100 percent. `0` for a missing year or a zero. */
	readonly height: number;
}

/** The bars of a {@link MiniBarChart} and where its zero line sits. */
interface MiniBars {
	readonly bars: readonly MiniBar[];
	/** The zero line, from 0 (top) to 100 (bottom) percent of the plot height. */
	readonly zero: number;
}

/**
 * Returns the `top` and `height` style of a known value's bar at `box`. A
 * reported zero has no height, so it draws as a 2 px mark on the zero line
 * and never reads as a missing year. The mark sits above the line, but never
 * above the top edge of the plot, so it stays inside the plot.
 */
function barStyle({ top, height }: BarBox): React.CSSProperties {
	return height === 0
		? { top: `max(0px, calc(${top}% - 2px))`, height: "2px" }
		: { top: `${top}%`, height: `${height}%` };
}

/**
 * Returns how the last ten years of `series` draw, on the scale of
 * {@link barBoxes}. A missing or non-finite point gets no bar.
 */
function miniBars(series: Series): MiniBars {
	const years = series.periods.slice(-MAX_YEARS);
	const offset = series.periods.length - years.length;
	const values = years.map((_, index) => {
		const value = series.points[offset + index]?.value;
		return typeof value === "number" && Number.isFinite(value) ? value : null;
	});
	const { boxes, zero } = barBoxes(values);
	const bars = years.map((period, index) => {
		const year = `FY${period.fiscalYear}`;
		return {
			key: `${index}-${year}`,
			year,
			value: values[index] ?? null,
			...(boxes[index] as BarBox),
		};
	});
	return { bars, zero };
}

/**
 * A small bar chart of one series, one bar per fiscal year, with the latest
 * figure above the bars. The latest figure and each bar open the source card
 * of their year (DESIGN.md §8: a point of a chart shows its own sources).
 * Overview's "Ten Years at a Glance" draws four of them.
 *
 * It draws the years the series has, up to the last ten. A negative value
 * draws below the zero line. A reported zero draws a 2 px mark on the zero
 * line. A missing or non-finite point leaves a gap with a small dot on the
 * zero line, so it never reads as zero. The earlier years draw in `chart-1`,
 * and the latest year in the stronger `primary`. The bars form a list, one item per year. The
 * name of each item is its year and value, with a dash for a missing year.
 * A known year's bar is a button, so hover, focus, a click or a tap opens its
 * card. A missing year has no source, so it is no button. There are no axes. The chart fills the width of
 * its card, so the phone layout of two charts to a row comes from the tab.
 */
function MiniBarChart({
	series,
	formatValue,
	className,
	...props
}: MiniBarChartProps) {
	const captionId = useId();
	const { bars, zero } = miniBars(series);
	const offset = series.periods.length - bars.length;
	const latest = bars.at(-1);
	const latestValue = latest?.value ?? null;
	const latestClaim = series.points[series.periods.length - 1] ?? null;
	const format = (value: number | null) =>
		value === null ? MISSING : formatValue(value);

	return (
		<figure
			data-slot="mini-bar-chart"
			aria-labelledby={captionId}
			className={cn("flex min-w-0 flex-col gap-2", className)}
			{...props}
		>
			<figcaption id={captionId} className="flex flex-col gap-0.5">
				<span className="text-muted-foreground text-sm">{series.label}</span>{" "}
				<span
					className={cn(
						"font-monospace text-lg",
						latestValue === null && MISSING_INK,
					)}
				>
					{latestValue === null || latestClaim === null ? (
						MISSING
					) : (
						<SourceTrigger claim={latestClaim}>
							{format(latestValue)}
						</SourceTrigger>
					)}
				</span>
			</figcaption>
			<div className="relative h-16">
				<ul className="flex h-full gap-0.5">
					{bars.map((bar, index) => {
						const claim = series.points[offset + index] ?? null;
						const mark =
							bar.value === null ? (
								<span
									data-slot="mini-bar-chart-gap"
									className="absolute left-1/2 size-1.5 -translate-1/2 rounded-full bg-muted-foreground/60"
									style={{ top: `${zero}%` }}
								/>
							) : (
								<span
									data-slot="mini-bar-chart-bar"
									className={cn(
										"absolute inset-x-0 mx-auto block max-w-6",
										bar.value > 0 ? "rounded-t-[2px]" : "rounded-b-[2px]",
										index === bars.length - 1 ? "bg-primary" : "bg-chart-1",
									)}
									style={barStyle(bar)}
								/>
							);
						const text = (
							<span className="sr-only">{`${bar.year}: ${format(bar.value)}`}</span>
						);
						return (
							<li key={bar.key} className="relative flex-1">
								{bar.value === null || claim === null ? (
									<>
										{mark}
										{text}
									</>
								) : (
									<SourceTrigger
										claim={claim}
										className="absolute inset-0 block"
									>
										{mark}
										{text}
									</SourceTrigger>
								)}
							</li>
						);
					})}
				</ul>
				<div
					className="pointer-events-none absolute inset-x-0 h-px bg-muted-foreground/50"
					style={{ top: `${zero}%` }}
					aria-hidden="true"
				/>
			</div>
			<div
				className="flex justify-between font-monospace text-muted-foreground text-xs"
				aria-hidden="true"
			>
				<span>{bars[0]?.year}</span>
				<span>{bars.length > 1 ? latest?.year : null}</span>
			</div>
		</figure>
	);
}

export {
	barStyle,
	type MiniBar,
	MiniBarChart,
	type MiniBarChartProps,
	type MiniBars,
	miniBars,
};
