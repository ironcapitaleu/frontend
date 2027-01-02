/**
 * The first sign that a visitor uses the page. A scroll counts through the finger or the wheel. A
 * screen reader can press a button with a `click` alone.
 */
const FIRST_USES = [
	"pointermove",
	"pointerdown",
	"keydown",
	"wheel",
	"click",
] as const;

/** The uses that are an action. A pointer that moves sends many events per second, so a second try waits for one of these. */
export const PRESSES = ["pointerdown", "keydown", "click"] as const;

/**
 * Calls `work` once, at the first of `uses`. Without `uses`, every use of the page counts.
 *
 * @returns A function that stops the wait.
 */
export function onFirstUse(
	work: () => void,
	uses: readonly string[] = FIRST_USES,
): () => void {
	const waiting = new AbortController();
	const start = () => {
		waiting.abort();
		work();
	};
	for (const use of uses) {
		window.addEventListener(use, start, {
			passive: true,
			signal: waiting.signal,
		});
	}
	return () => waiting.abort();
}
