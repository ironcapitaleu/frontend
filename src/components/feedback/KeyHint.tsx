import type { ReactNode } from "react";

/** The props of {@link KeyHint}. */
export interface KeyHintProps {
	/** The name of the key, such as `M`. */
	children: ReactNode;
}

/**
 * The key that presses a button, as a small keycap after the label of the button. The border says
 * that it is a key, so X does not read as a close icon. A phone shows none. A
 * screen reader reads the key from `aria-keyshortcuts` of the button.
 */
export function KeyHint({ children }: KeyHintProps) {
	return (
		<span
			aria-hidden="true"
			className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-current/35 px-1 font-sans-serif text-[0.6875rem] leading-none font-medium opacity-75 max-sm:hidden"
		>
			{children}
		</span>
	);
}
