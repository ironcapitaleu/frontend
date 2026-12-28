import type * as React from "react";

import { Logo } from "@/components/ui/logo";
import { WatermarkLogo } from "./ChartWatermark";

/** Props for {@link ChartImage}. */
export interface ChartImageProps {
	/** The name of the company, such as `Apple Inc.`, or the names of several with commas between them. */
	company: string;
	/** The ticker after the name, or `null` for a company without one and for several companies. */
	ticker: string | null;
	/** The title of the chart without its number, such as `Revenue by Segment`. */
	title: string;
	/** Names the periods and the unit, such as `FY2015 to FY2026 · USD`. */
	caption: string;
	/** What a reader of the picture must know about the values, such as the stock splits or an amount without room in the chart. A quiet line under the chart shows it. */
	note?: string | null;
	/** The chart with its legend. */
	chart: React.ReactNode;
	/** The lines at the right of the foot. */
	lines: {
		/** Names the filings behind the numbers. */
		readonly source: string;
		/** Says that some numbers are calculated, or `null`. */
		readonly note: string | null;
		/** The address of the page. */
		readonly address: string;
	};
}

/**
 * The picture that "Save as image" saves (DESIGN.md §3 "Charts"). It names the
 * company and the chart, draws the chart under the faint logo of
 * `ChartWatermark`, and closes with the logo and the source. It is always
 * 800 px wide, so an image from a phone reads like one from a desktop. It never
 * holds a table of figures.
 */
export function ChartImage({
	company,
	ticker,
	title,
	caption,
	note = null,
	chart,
	lines,
}: ChartImageProps) {
	return (
		<div
			data-slot="chart-image"
			className="w-[800px] bg-background p-9 text-left text-foreground"
		>
			<div className="flex items-baseline gap-2.5">
				<span className="font-classic text-3xl leading-tight">{company}</span>
				{ticker !== null && (
					<span className="font-monospace text-lg text-muted-foreground">
						{ticker}
					</span>
				)}
			</div>
			<div className="mt-1.5 text-lg text-muted-foreground">
				{`${title} · ${caption}`}
			</div>
			{/* A touch screen makes the entries of a legend taller. The image has no touch. A mark that fades in is blank in the image, so no mark is animated. */}
			<div className="relative mt-6 [&_*]:animate-none! [&_[data-slot=parts-donut]_button]:min-h-8 [&_[data-slot=series-legend]_button]:min-h-0">
				{chart}
				<WatermarkLogo />
			</div>
			{note !== null && (
				<div className="mt-4 text-sm text-muted-foreground">{note}</div>
			)}
			<div className="mt-6 flex items-center justify-between gap-8 border-t border-border pt-5">
				<Logo arrangement="inline" size={34} className="shrink-0" />
				<div className="flex flex-col gap-1 text-right">
					<span className="text-base">{lines.source}</span>
					{lines.note !== null && (
						<span className="text-sm text-muted-foreground">{lines.note}</span>
					)}
					<span className="font-monospace text-sm text-muted-foreground">
						{lines.address}
					</span>
				</div>
			</div>
		</div>
	);
}
