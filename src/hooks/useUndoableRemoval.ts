import { type RefObject, useEffect, useRef } from "react";

import { toast } from "../components/ui/sonner";

/** The list that {@link useUndoableRemoval} changes, and how its toasts name an item. */
export interface UndoableList<Item> {
	/**
	 * Takes the focus when the button that had it goes away, so it needs
	 * `tabIndex={-1}`. Render it in every state of the list, because without it a
	 * toast has no button.
	 */
	section: RefObject<HTMLElement | null>;
	idOf: (item: Item) => string;
	/** The name of the item at the start of a toast. */
	nameOf: (item: Item) => string;
	/** The word in a toast. It matches the button, such as "deleted" for "Delete". */
	removed: "removed" | "deleted";
	/** Resolves whether the item is off the list. */
	remove: (item: Item) => Promise<boolean>;
	/** Resolves whether the item is back on the list. */
	restore: (item: Item) => Promise<boolean>;
	/** Whether a removal of the item offers "Undo". Each one does by default. */
	canRestore?: (item: Item) => boolean;
}

/**
 * Removes an item from a list and reports the result in a toast. The toast of a
 * removal offers "Undo" if `canRestore` allows it, and the toast of a failure offers
 * "Try again". Each button acts once, and only while its toast is the newest one of
 * the item. The toasts with a button close when the component unmounts.
 *
 * `removeItem` needs the pressed button, because the button goes away with the item.
 * The focus then moves to the section, unless the user moved on.
 *
 * Call `closeToast` before another change of the item. It closes the newest toast with
 * a button, because that button acts on the item as it was. A toast without a button
 * stays open.
 *
 * `focusSection` moves the focus to the section and keeps the scroll position.
 */
export function useUndoableRemoval<Item>({
	section,
	idOf,
	nameOf,
	removed,
	remove,
	restore,
	canRestore = () => true,
}: UndoableList<Item>) {
	/** The newest toast with a button, for each item by ID. */
	const openToasts = useRef(new Map<string, string | number>());

	useEffect(() => {
		const toasts = openToasts.current;
		// A toast outlives the list, and its action cannot change the next list.
		return () => {
			for (const id of toasts.values()) toast.dismiss(id);
			toasts.clear();
		};
	}, []);

	// Without `preventScroll`, the browser scrolls to the top of a list that is taller
	// than the window.
	const focusSection = () => section.current?.focus({ preventScroll: true });

	const closeToast = (item: Item) => {
		const id = openToasts.current.get(idOf(item));
		if (id !== undefined) toast.dismiss(id);
		openToasts.current.delete(idOf(item));
	};

	const offer = (
		item: Item,
		show: typeof toast.success,
		text: string,
		label: string,
		act: () => void,
	) => {
		if (section.current === null) {
			show(text);
			return;
		}
		const id = show(text, {
			action: {
				label,
				onClick: ({ currentTarget }) => {
					// A closing toast still takes a click for a moment.
					if (openToasts.current.get(idOf(item)) !== id) return;
					// The toaster sends the focus back to a button that can be gone. The list stays.
					if (document.activeElement === currentTarget) focusSection();
					act();
				},
			},
		});
		openToasts.current.set(idOf(item), id);
	};

	const removeItem = async (item: Item, button: HTMLElement) => {
		const name = nameOf(item);
		closeToast(item);
		if (!(await remove(item))) {
			offer(item, toast.error, `${name} was not ${removed}.`, "Try again", () =>
				removeItem(item, button),
			);
			return;
		}
		// The button goes away. A user who moved on keeps the focus.
		const focused = document.activeElement;
		if (focused === button || focused === document.body) focusSection();
		const text = `${name} is ${removed}.`;
		if (canRestore(item)) {
			offer(item, toast.success, text, "Undo", () => restoreItem(item));
		} else {
			toast.success(text);
		}
	};

	const restoreItem = async (item: Item) => {
		const name = nameOf(item);
		closeToast(item);
		if (await restore(item)) {
			toast.success(`${name} is saved.`);
			return;
		}
		offer(item, toast.error, `${name} was not saved.`, "Try again", () =>
			restoreItem(item),
		);
	};

	return { removeItem, closeToast, focusSection };
}
