import { cn } from "@/lib/utils";
import { MISSING, MISSING_INK } from "../../../components/screener/format";
import type { RatioTile } from "./capitalRatios";
import { ratioHistory } from "./ratioHistory";

/**
 * The strip of ratios at the top of Capital structure (DESIGN.md §8 "Capital
 * Structure"). Each tile gives a ratio at the fiscal year, small bars of its
 * history, and its change on the year before in `chart-1` blue for either
 * direction, or in muted ink why it has no value. Six
 * tiles in a row on a desktop, two columns on a phone. The tiles share
 * their rows, so the values line up when a label wraps.
 */
export function CapitalRatioStrip({ tiles }: { tiles: readonly RatioTile[] }) {
	return (
		<section aria-label="Ratios" className="lg:col-span-2">
			<dl className="grid grid-cols-2 gap-y-0 border-t-2 border-foreground lg:grid-cols-6">
				{tiles.map((tile) => (
					<div
						key={tile.label}
						className="row-span-4 grid grid-rows-subgrid gap-y-1.5 border-b border-border py-4 pr-3 even:border-l even:pl-3 lg:border-b-0 lg:[&:not(:first-child)]:border-l lg:[&:not(:first-child)]:pl-4"
					>
						<dt className="self-end text-sm text-muted-foreground">
							{tile.label}
						</dt>
						<dd
							className={cn(
								"font-monospace text-lg font-medium sm:text-xl lg:text-lg xl:text-xl",
								tile.value === MISSING && MISSING_INK,
							)}
						>
							{tile.value}
						</dd>
						<dd aria-hidden="true">
							<HistoryBars values={tile.history} />
						</dd>
						<dd
							className={cn(
								"text-sm",
								tile.value === MISSING
									? "text-muted-foreground"
									: "text-chart-1",
							)}
						>
							{tile.note}
						</dd>
					</div>
				))}
			</dl>
		</section>
	);
}

/**
 * Small bars of a ratio over the fiscal years, oldest first, on one scale. The
 * last bar, the chosen year, is full, and the others fade. A value below zero
 * draws under a hairline at zero, which shows only then. A zero draws a 1 px
 * mark, and a missing value draws no bar.
 */
function HistoryBars({ values }: { values: readonly (number | null)[] }) {
	const { above, bars } = ratioHistory(values);
	return (
		<div className="relative flex h-7 w-fit gap-[3px]">
			{above < 1 && (
				<span
					data-slot="zero-line"
					// The line reaches past the bars, so a lone bar does not hide it.
					className="absolute -inset-x-[3px] h-px bg-border"
					style={{ top: percent(above) }}
				/>
			)}
			{bars.map((bar, index) => (
				<span
					// biome-ignore lint/suspicious/noArrayIndexKey: The bars hold one place per fiscal year, in a fixed order.
					key={index}
					className="relative w-1.5"
				>
					{bar && (
						<span
							data-side={bar.side}
							className={cn(
								"absolute inset-x-0 min-h-px bg-chart-1",
								bar.side === "below" ? "rounded-b-[2px]" : "rounded-t-[2px]",
								index < bars.length - 1 && "opacity-40",
							)}
							style={{
								height: percent(bar.height),
								...(bar.side === "below"
									? { top: percent(above) }
									: {
											// Keeps the mark of a zero inside the plot when no value is above zero.
											bottom: `min(${percent(1 - above)}, calc(100% - 1px))`,
										}),
							}}
						/>
					)}
				</span>
			))}
		</div>
	);
}

/** Writes a share of the plot as a CSS percentage. */
function percent(share: number): string {
	return `${share * 100}%`;
}
