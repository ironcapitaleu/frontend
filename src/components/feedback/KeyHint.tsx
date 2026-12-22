import type { ReactNode } from "react";

/** The props of {@link KeyHint}. */
export interface KeyHintProps {
	/** The name of the key, such as `M`. */
	children: ReactNode;
}

/**
 * The key that presses a button, in mono after the label of the button. A phone shows none. A
 * screen reader reads the key from `aria-keyshortcuts` of the button.
 */
export function KeyHint({ children }: KeyHintProps) {
	return (
		<span
			aria-hidden="true"
			className="font-monospace text-xs opacity-70 max-sm:hidden"
		>
			{children}
		</span>
	);
}
