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

/** The widgets that take a letter for themselves, such as a list that jumps to an entry. */
const TYPING_WIDGETS =
	"[role=combobox], [role=listbox], [role=menu], [role=textbox]";

/** The elements that Enter presses, opens or changes when they hold the focus. */
const ENTER_TARGETS = "a[href], button, select, summary, [role=button]";

/** Whether the page shows a dialog, which keeps the one-key shortcuts for itself. */
export function isDialogOpen(): boolean {
	return document.querySelector("[role=dialog], [role=alertdialog]") !== null;
}

/** Whether an event lands in a field the visitor types in. */
export function isField(target: EventTarget | null): boolean {
	return (
		target instanceof HTMLInputElement ||
		target instanceof HTMLTextAreaElement ||
		target instanceof HTMLSelectElement ||
		(target instanceof HTMLElement && target.isContentEditable)
	);
}

/**
 * Whether a key press is a one-key shortcut of the feedback tools, such as M. A key with ⌘, Ctrl
 * or Alt belongs to the browser, a held key counts once, and a key pressed in a field or a list
 * stays there. Enter on a focused link or button presses that link or button.
 *
 * @param key - The key of the shortcut, such as `m` or `Enter`. The case does not matter.
 */
export function isShortcut(event: KeyboardEvent, key: string): boolean {
	const { target } = event;
	if (
		event.key.toLowerCase() !== key.toLowerCase() ||
		event.defaultPrevented ||
		event.metaKey ||
		event.ctrlKey ||
		event.altKey ||
		event.repeat ||
		isField(target)
	) {
		return false;
	}
	if (!(target instanceof Element)) {
		return true;
	}
	return (
		target.closest(TYPING_WIDGETS) === null &&
		(event.key !== "Enter" || target.closest(ENTER_TARGETS) === null)
	);
}

function isApple(): boolean {
	return (
		typeof navigator !== "undefined" &&
		/Macintosh|iPhone|iPad/.test(navigator.userAgent)
	);
}
