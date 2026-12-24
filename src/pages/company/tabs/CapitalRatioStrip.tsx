import * as React from "react";

import { HelpToggle } from "@/components/ui/help-toggle";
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
 * their rows, so the values line up when a label wraps. A "?" after each label
 * opens how that ratio is calculated and what it means, under the strip. One
 * text is open at a time.
 */
export function CapitalRatioStrip({ tiles }: { tiles: readonly RatioTile[] }) {
	const explainerId = React.useId();
	const panelRef = React.useRef<HTMLDivElement>(null);
	// A closed panel keeps its text, so the text does not vanish while the panel folds.
	const [shownLabel, setShownLabel] = React.useState<string | null>(null);
	const [isOpen, setIsOpen] = React.useState(false);
	const toggle = (label: string) => {
		setIsOpen(!isOpen || label !== shownLabel);
		setShownLabel(label);
	};
	// When a top "?" opens the panel on a phone, the panel can lie below the screen.
	const reveal = () => panelRef.current?.scrollIntoView({ block: "nearest" });
	// biome-ignore lint/correctness/useExhaustiveDependencies: A swap of the text of an open panel runs no transition, so the new text reveals itself here.
	React.useEffect(() => {
		if (panelRef.current?.offsetHeight) reveal();
	}, [shownLabel]);
	return (
		<section aria-label="Ratios" className="lg:col-span-2">
			<dl className="grid grid-cols-2 gap-y-0 border-t-2 border-foreground lg:grid-cols-6">
				{tiles.map((tile) => (
					<div
						key={tile.label}
						className="row-span-4 grid grid-rows-subgrid gap-y-1.5 border-b border-border py-4 pr-3 even:border-l even:pl-3 lg:border-b-0 lg:[&:not(:first-child)]:border-l lg:[&:not(:first-child)]:pl-4"
					>
						<dt className="-mr-3 self-end text-sm text-muted-foreground">
							<LabelWithHelp
								label={tile.label}
								help={
									<HelpToggle
										open={isOpen && shownLabel === tile.label}
										className="-my-1 ml-1.5 inline-grid align-middle print:hidden"
										aria-label={`What ${tile.label} shows`}
										aria-controls={explainerId}
										onClick={() => toggle(tile.label)}
									/>
								}
							/>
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
			<div
				ref={panelRef}
				id={explainerId}
				onTransitionEnd={() => isOpen && reveal()}
				className={cn(
					// The margin keeps the text above the feedback button when the page scrolls to it.
					"grid scroll-mb-20 transition-[grid-template-rows] duration-200 ease-out",
					isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
				)}
			>
				<div className="overflow-hidden" inert={!isOpen}>
					<div className="mt-3 rounded-lg border border-border bg-accent px-3.5 py-3 text-foreground">
						<p className="text-sm">
							{tiles.find(({ label }) => label === shownLabel)?.explainer}
						</p>
					</div>
				</div>
			</div>
		</section>
	);
}

/** Writes `label` with its "?", which stays on the line of the last word when the label wraps. */
function LabelWithHelp({
	label,
	help,
}: {
	label: string;
	help: React.ReactNode;
}) {
	const lastWord = label.lastIndexOf(" ") + 1;
	return (
		<>
			{label.slice(0, lastWord)}
			<span className="whitespace-nowrap">
				{label.slice(lastWord)}
				{help}
			</span>
		</>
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
