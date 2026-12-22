import { useMemo } from "react";
import type * as React from "react";

import type { ScreenerRow } from "@/lib/screener/source";
import { cn } from "@/lib/utils";

import { buildSummaryCells } from "./ScreenerSummary.logic";
import { CHANGE_TONE_CLASS } from "./format";

/** Props for {@link ScreenerSummary}. */
interface ScreenerSummaryProps
	extends Omit<React.ComponentProps<"section">, "children"> {
	/** The rows that pass the current filters, a subset of `universe`. */
	matched: readonly ScreenerRow[];
	/** Every row the screener searches. */
	universe: readonly ScreenerRow[];
}

/**
 * A strip of five medians above the results: revenue growth, operating
 * margin, FCF margin, net debt, and the 1-year change in common shares. Each
 * cell also prints the universe median, so the reader compares the current
 * screen with every company at a glance.
 *
 * The growth median takes the `positive` or `negative` token, as the growth
 * column of the table does. A median without data reads `—`. The strip shows
 * two columns on a phone and five from the `md` breakpoint.
 */
function ScreenerSummary({
	matched,
	universe,
	className,
	...props
}: ScreenerSummaryProps) {
	const cells = useMemo(
		() => buildSummaryCells(matched, universe),
		[matched, universe],
	);

	return (
		<section
			aria-label="Medians of the results"
			className={className}
			{...props}
		>
			{/* The hairlines are a 1 px gap over the border token. They stay even
			    only while the grid is full, so the last of the five cells spans
			    both columns on a phone. */}
			<dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-5">
				{cells.map((cell) => (
					<div
						key={cell.label}
						className="flex flex-col gap-1 bg-card px-4 py-3 last:col-span-2 md:last:col-span-1"
					>
						<dt className="text-sm font-medium tracking-wider text-muted-foreground uppercase">
							{cell.label}
						</dt>
						<dd
							className={cn(
								"font-monospace text-3xl font-medium",
								// A flat headline median keeps full ink. Dimmed, it would
								// read as missing. Dense rows use the muted neutral tone.
								cell.tone === "neutral"
									? "text-foreground"
									: CHANGE_TONE_CLASS[cell.tone],
							)}
						>
							{cell.value}
						</dd>
						<dd className="text-sm text-muted-foreground">
							Universe <span className="font-monospace">{cell.universe}</span>
						</dd>
					</div>
				))}
			</dl>
		</section>
	);
}

export { ScreenerSummary, type ScreenerSummaryProps };
