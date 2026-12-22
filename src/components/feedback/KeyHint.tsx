import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** The props of {@link KeyHint}. */
export interface KeyHintProps {
	/** The name of the key, such as `M`. */
	children: ReactNode;
	/** Whether the label has a color of its own, such as red, so the hint needs a stronger tone. */
	isOnColor?: boolean;
}

/**
 * The key that presses a button, in a muted tone after the label of the button. It has the font and
 * the size of the label, so both sit on one line. A phone shows none. A screen reader reads the key
 * from `aria-keyshortcuts` of the button.
 */
export function KeyHint({ children, isOnColor = false }: KeyHintProps) {
	return (
		<span
			aria-hidden="true"
			className={cn(
				"font-normal max-sm:hidden",
				isOnColor ? "opacity-90" : "opacity-70",
			)}
		>
			{children}
		</span>
	);
}
