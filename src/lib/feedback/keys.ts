/**
 * The keys that submit a feedback form, such as the report or a mark: ⌘Enter on Apple devices,
 * Ctrl+Enter elsewhere.
 */
export const SUBMIT_KEYS = isApple() ? "⌘Enter" : "Ctrl+Enter";

/**
 * The key that shows, while the visitor holds it, what a click in feedback mode marks: ⌘ on Apple
 * devices, Ctrl elsewhere.
 */
export const PREVIEW_KEY = isApple() ? "⌘" : "Ctrl";

function isApple(): boolean {
	return (
		typeof navigator !== "undefined" &&
		/Macintosh|iPhone|iPad/.test(navigator.userAgent)
	);
}
