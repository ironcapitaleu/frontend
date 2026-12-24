import { X } from "lucide-react";
import type * as React from "react";

import { cn } from "@/lib/utils";

import { CHIP_REMOVE_SLOT } from "./focus-after-remove";

/**
 * The chip that `FilterChip` and `FilterChipToggle` share: outlined in
 * `muted-foreground` at the `rounded-lg` radius, with no fill.
 */
const CHIP =
	"inline-flex h-7 max-w-full items-center gap-1.5 rounded-lg border border-muted-foreground bg-transparent pl-2.5 text-base text-foreground";

interface FilterChipProps
	extends Omit<React.ComponentProps<"span">, "children"> {
	/** Names the filter, for example "P/E". */
	label: string;
	/** The bound in mono, for example `≤ 20`. Leave it empty for a switch. */
	value?: string;
	/** Called when the reader removes the filter. */
	onRemove: () => void;
	/** Whether the chip is filled with ink. */
	inverted?: boolean;
	/** The name of the remove button. It defaults to "Remove {label} filter". */
	removeLabel?: string;
}

/**
 * A small chip that names one active filter and offers a button to remove it.
 * An `inverted` chip is ink on paper flipped, for a chip that stands beside
 * filter buttons that are on.
 *
 * The remove button is labelled "Remove {label} filter". Its hit area is 49.5
 * by 49.5 px. It grows left over the chip and 9 px above and below it, but never
 * past the chip's right edge, so a neighboring chip keeps its own clicks.
 * Leave at least 9 px of clear space above and below a chip row.
 *
 * The hit area covers the right end of the chip. A short bound such as `DE`
 * or `5` sits inside it, so a click on that bound removes the filter. With no
 * bound, a click on the tail of the label removes it. Keeping the hit area off
 * the text would need about 22.5 px of right padding, which leaves the X
 * floating in a gutter, so the text stays clickable.
 *
 * The chip does not move focus when it goes. A row of chips uses
 * `useFocusAfterRemove`, so a reader on the keyboard keeps their place.
 *
 * The chip holds no state, so `onRemove` can fire twice on a fast double
 * click, and the caller must tolerate removing a filter that is already gone.
 * Use a `Badge` for a label that the reader cannot remove.
 */
function FilterChip({
	label,
	value,
	onRemove,
	removeLabel,
	inverted = false,
	className,
	...props
}: FilterChipProps) {
	return (
		<span
			data-slot="filter-chip"
			className={cn(
				CHIP,
				"pr-1",
				inverted && "border-foreground bg-foreground text-background",
				className,
			)}
			{...props}
		>
			<span className="truncate">{label}</span>
			{value ? <span className="shrink-0 font-monospace">{value}</span> : null}
			{/* A raw button, not the shared Button: its smallest icon size is 27 px,
			    which leaves 2.25 px above and below in the 31.5 px chip and swallows the
			    right padding. .btn-tactile's lift and shadow on a 22.5 px icon read as
			    jitter. The color change is the feedback. */}
			<button
				type="button"
				data-slot={CHIP_REMOVE_SLOT}
				aria-label={removeLabel ?? `Remove ${label} filter`}
				onClick={onRemove}
				className={cn(
					"relative inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-sm transition-colors outline-none after:absolute after:-inset-y-3 after:-right-1 after:-left-5 focus-visible:ring-[3px]",
					inverted
						? "text-background/70 hover:bg-background/20 hover:text-background focus-visible:ring-background"
						: "text-muted-foreground hover:bg-foreground/10 hover:text-foreground focus-visible:ring-ring/50",
				)}
			>
				<X className="size-3" aria-hidden="true" />
			</button>
		</span>
	);
}

interface FilterChipToggleProps
	extends Omit<React.ComponentProps<"button">, "children" | "onClick"> {
	/** Names the filter, for example "10-K". */
	label: string;
	/** A count or bound in mono, for example `5`. */
	value?: string;
	/** Whether the filter is on. */
	pressed: boolean;
	/** Called with the new state when the reader presses the chip. */
	onPressedChange: (pressed: boolean) => void;
}

/**
 * A chip that the reader presses to turn one filter on or off, for a row of
 * choices such as the filing types of the Filings tab. It is a button with
 * `aria-pressed`, so screen readers announce it as a toggle. A pressed chip
 * is inverted, ink on paper flipped (`bg-foreground text-background`), like
 * the active preset. Use `FilterChip` for a filter that is already on and that
 * the reader only removes.
 */
function FilterChipToggle({
	label,
	value,
	pressed,
	onPressedChange,
	className,
	...props
}: FilterChipToggleProps) {
	return (
		<button
			type="button"
			data-slot="filter-chip-toggle"
			aria-pressed={pressed}
			onClick={() => onPressedChange(!pressed)}
			className={cn(
				CHIP,
				"shrink-0 cursor-pointer pr-2.5 transition-colors outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:bg-foreground/90",
				className,
			)}
			{...props}
		>
			<span className="truncate">{label}</span>
			{value ? <span className="shrink-0 font-monospace">{value}</span> : null}
		</button>
	);
}

export {
	FilterChip,
	type FilterChipProps,
	FilterChipToggle,
	type FilterChipToggleProps,
};
