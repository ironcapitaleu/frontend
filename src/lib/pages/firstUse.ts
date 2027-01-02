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

/**
 * Calls `work` once, at the first use of the page.
 *
 * @returns A function that stops the wait.
 */
export function onFirstUse(work: () => void): () => void {
	const waiting = new AbortController();
	const start = () => {
		waiting.abort();
		work();
	};
	for (const use of FIRST_USES) {
		window.addEventListener(use, start, {
			passive: true,
			signal: waiting.signal,
		});
	}
	return () => waiting.abort();
}
