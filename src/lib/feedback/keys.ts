/**
 * The keys that submit a feedback form, such as the report or a mark: ⌘Enter on Apple devices,
 * Ctrl+Enter elsewhere.
 */
export const SUBMIT_KEYS =
	typeof navigator !== "undefined" &&
	/Macintosh|iPhone|iPad/.test(navigator.userAgent)
		? "⌘Enter"
		: "Ctrl+Enter";
