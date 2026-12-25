import * as React from "react";

import { cn } from "@/lib/utils";
import {
	FADE_TRANSITION,
	FADED_OPACITY,
	previewsOnHover,
	type SeriesFocus,
} from "./series-focus";

/** One series that a {@link SeriesLegend} names. */
export interface SeriesLegendEntry {
	/** A key that is unique in the legend. */
	readonly key: string;
	readonly name: string;
	/** The color of the swatch, a CSS color such as `var(--chart-1)`. */
	readonly color: string;
	/** A figure under the name in large mono, such as the latest value `$94.9B`. */
	readonly figure?: string;
}

/** Props for {@link SeriesLegend}. */
export interface SeriesLegendProps extends React.ComponentProps<"ul"> {
	/** The series in the order of the chart. */
	entries: readonly SeriesLegendEntry[];
	/** The mark that the swatch mirrors: a square for `bar`, a short line for `line`. */
	mark: "bar" | "line";
	/** The focus of the chart. With it, each series entry is a toggle that focuses its series. */
	focus?: SeriesFocus;
	/** Entries after the series that name no series, such as "Derived quarter". Each is an `li`. */
	children?: React.ReactNode;
}

/**
 * The legend above the plot of a chart (DESIGN.md §3 "Legend and labels").
 * It is left-aligned, in `muted-foreground`, in the order of the series. A
 * swatch in the series color mirrors the mark of the chart. An entry with a
 * figure shows it under the name in large mono `foreground`. A chart that got a
 * single series passes no entry, and the legend then shows its other entries
 * alone, or nothing. A chart that got several series and draws one passes its
 * entry without a `focus`, so the legend names it.
 *
 * With a `focus`, each series entry is a toggle button with `aria-pressed`
 * (DESIGN.md §3 "Focus"). A click, `Enter`, or `Space` adds its series to
 * the focus or takes it out, and `Escape` clears the focus. A focused entry
 * takes a `muted` fill and `foreground` text. The swatch of a faded series
 * fades. A hover with a fine pointer, or keyboard focus, previews the series.
 * "Show all" follows the last entry while a focus holds, and a press moves
 * the keyboard focus to the list.
 */
export function SeriesLegend({
	entries,
	mark,
	focus,
	children,
	className,
	...props
}: SeriesLegendProps) {
	const list = React.useRef<HTMLUListElement>(null);
	if (entries.length === 0 && !children) return null;
	return (
		<ul
			ref={list}
			// "Show all" leaves the legend when pressed, so the list takes the keyboard focus.
			tabIndex={-1}
			data-slot="series-legend"
			className={cn(
				"flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground outline-none",
				focus && "gap-x-1",
				className,
			)}
			{...props}
		>
			{entries.map(({ key, name, color, figure }) => {
				const swatch = (
					<span
						aria-hidden="true"
						className={cn(
							mark === "bar" ? "size-2.5" : "h-0.5 w-3",
							FADE_TRANSITION,
						)}
						style={{
							backgroundColor: color,
							opacity: focus?.isFaded(key) ? FADED_OPACITY : 1,
						}}
					/>
				);
				const label =
					figure === undefined ? (
						<>
							{swatch}
							{name}
						</>
					) : (
						<span className="flex flex-col items-start">
							<span className="flex items-center gap-1.5">
								{swatch}
								{name}
								<span className="sr-only">, </span>
							</span>
							<span
								className={cn(
									"font-monospace text-3xl text-foreground",
									FADE_TRANSITION,
								)}
								style={{ opacity: focus?.isFaded(key) ? FADED_OPACITY : 1 }}
							>
								{figure}
							</span>
						</span>
					);
				return (
					<li key={key} className="flex items-center gap-1.5">
						{focus ? (
							<FocusToggle focus={focus} seriesKey={key}>
								{label}
							</FocusToggle>
						) : (
							label
						)}
					</li>
				);
			})}
			{children}
			{focus && focus.focus.length > 0 && (
				<li className="flex items-center">
					<button
						type="button"
						className="btn-tactile rounded-sm px-1.5 py-0.5 text-foreground underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11"
						onClick={() => {
							focus.clear();
							list.current?.focus();
						}}
					>
						Show all
					</button>
				</li>
			)}
		</ul>
	);
}

/** A legend entry as a toggle button that focuses its series. */
function FocusToggle({
	focus,
	seriesKey,
	children,
}: {
	focus: SeriesFocus;
	seriesKey: string;
	children: React.ReactNode;
}) {
	const pressed = focus.named.includes(seriesKey);
	return (
		<button
			type="button"
			aria-pressed={pressed}
			className={cn(
				"btn-tactile flex items-center gap-1.5 rounded-sm px-1.5 py-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11",
				pressed && "bg-muted text-foreground",
			)}
			onClick={() => focus.toggle(seriesKey)}
			onKeyDown={(event) => {
				if (event.key !== "Escape") return;
				// The focus uses the key, so it does not also leave a paused feedback mode.
				if (focus.named.length > 0) event.preventDefault();
				focus.clear();
			}}
			onPointerEnter={() => {
				if (previewsOnHover()) focus.setPreview(seriesKey);
			}}
			onPointerLeave={() => focus.setPreview(null)}
			onFocus={(event) => {
				if (event.currentTarget.matches(":focus-visible")) {
					focus.setPreview(seriesKey);
				}
			}}
			onBlur={() => focus.setPreview(null)}
		>
			{children}
		</button>
	);
}
