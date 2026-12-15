import { cn } from "@/lib/utils";
import { MISSING, MISSING_INK } from "../../../components/screener/format";
import type { RatioTile } from "./capitalRatios";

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
 * Small bars of a ratio over the fiscal years, oldest first, scaled to the
 * largest size. The last bar, the chosen year, is full, and the others fade. A value below zero
 * draws as an outline. A missing value draws no bar.
 */
function HistoryBars({ values }: { values: readonly (number | null)[] }) {
	const largest = Math.max(0, ...values.map((value) => Math.abs(value ?? 0)));
	return (
		<div className="flex h-7 items-end gap-[3px]">
			{values.map((value, index) => (
				<span
					// biome-ignore lint/suspicious/noArrayIndexKey: The bars hold one place per fiscal year, in a fixed order.
					key={index}
					className={cn(
						"w-1.5 rounded-t-[2px]",
						value !== null && value < 0
							? "border border-chart-1"
							: "bg-chart-1",
						index < values.length - 1 && "opacity-40",
					)}
					style={{
						height:
							value === null || largest === 0
								? 0
								: `max(2px, ${(Math.abs(value) / largest) * 100}%)`,
					}}
				/>
			))}
		</div>
	);
}
