import { useCallback, useSyncExternalStore } from "react";

/**
 * Returns `true` while the screen is at least `width` px wide. Use it where the
 * width comes from data. For a fixed width, use a breakpoint of Tailwind.
 * In the HTML that the build writes, no screen exists, and it returns `false`.
 */
export function useMinWidth(width: number): boolean {
	const query = `(min-width: ${width}px)`;
	const subscribe = useCallback(
		(onChange: () => void) => {
			const list = window.matchMedia(query);
			list.addEventListener("change", onChange);
			return () => list.removeEventListener("change", onChange);
		},
		[query],
	);
	return useSyncExternalStore(
		subscribe,
		() => window.matchMedia(query).matches,
		() => false,
	);
}
