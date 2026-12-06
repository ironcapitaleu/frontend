import * as React from "react";

/** How long a text rests before it counts as settled, in ms. */
export const SETTLE_MS = 600;

/**
 * Returns `text` once it has stayed the same for {@link SETTLE_MS}, and the
 * text before it until then. A live region that shows it speaks a range once
 * the range rests, not at each step of a drag.
 */
export function useSettled(text: string): string {
	const [settled, setSettled] = React.useState(text);
	React.useEffect(() => {
		const timer = setTimeout(() => setSettled(text), SETTLE_MS);
		return () => clearTimeout(timer);
	}, [text]);
	return settled;
}
