import type * as React from "react";

import { cn } from "@/lib/utils";

/**
 * The look of a pressed chip, and of the "?" while its definition is open.
 * Dark fills with ink, because `accent` there is close to the panel.
 */
export const PRESSED =
	"border-foreground/45 bg-accent text-foreground dark:bg-foreground/12";

/** The props of a `HelpToggle`. */
export interface HelpToggleProps
	extends Omit<React.ComponentProps<"button">, "children" | "aria-expanded"> {
	/** Whether the definition that the "?" controls is open. */
	readonly open: boolean;
	/**
	 * The classes that grow the hit area to 47.5 px around the 22.5 px circle.
	 * A dense row passes its own, so the area does not cover a neighbour.
	 */
	readonly hitArea?: string;
}

/**
 * The "?" that opens and closes a definition, such as what a chart counts or
 * what the search prefixes do. A 22.5 px circle with a muted ring, filled while
 * the definition is open. Every "?" of the app is this component. The caller
 * owns the open state, names the definition with `aria-controls`, and says
 * what the "?" explains with `aria-label`.
 */
export function HelpToggle({
	open,
	hitArea = "after:-inset-3",
	className,
	...props
}: HelpToggleProps) {
	return (
		<button
			type="button"
			aria-expanded={open}
			className={cn(
				"btn-tactile relative grid size-5 shrink-0 place-items-center rounded-full border border-muted-foreground/60 text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring after:absolute after:content-['']",
				hitArea,
				open && PRESSED,
				className,
			)}
			{...props}
		>
			?
		</button>
	);
}
