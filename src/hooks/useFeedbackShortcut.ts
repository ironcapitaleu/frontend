import { useEffect } from "react";

/**
 * Calls `onShortcut` when the visitor presses ⌘⇧K on a Mac or Ctrl+Shift+K elsewhere, the
 * shortcut that opens the feedback panel. The page keeps no other use of the keys.
 *
 * @param onShortcut - What the shortcut does.
 */
export function useFeedbackShortcut(onShortcut: () => void): void {
	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (isFeedbackShortcut(event)) {
				event.preventDefault();
				onShortcut();
			}
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [onShortcut]);
}

/** Whether a key press is the feedback shortcut. */
export function isFeedbackShortcut(
	event: Pick<
		KeyboardEvent,
		"key" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey"
	>,
): boolean {
	return (
		(event.metaKey || event.ctrlKey) &&
		event.shiftKey &&
		!event.altKey &&
		event.key.toLowerCase() === "k"
	);
}
