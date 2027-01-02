import { loadToast } from "@/components/ui/sonner/loadToast";

/**
 * Loads the code of a popup after a press, and runs `open` once it is there. If the visitor presses or
 * focuses something else before that, the popup stays closed.
 *
 * If the code does not load, a toast offers to load the document again, because only a new document
 * knows the files of a new release. If the code of the toast does not load either, the document loads
 * again at once, unless the browser is offline.
 *
 * @param load - Loads the code of the popup.
 * @param open - Opens the popup.
 * @param trigger - The button of the popup. A second press on it changes nothing. Without it, each press ends the wait.
 * @param reload - Loads the document again. A test can give another one.
 * @returns The wait, which is over once it is aborted. Abort it when the trigger leaves the page.
 */
export function openWhenLoaded(
	load: () => Promise<void>,
	open: () => void,
	trigger: HTMLElement | null = null,
	reload = () => window.location.reload(),
): AbortController {
	const wait = new AbortController();
	const { signal } = wait;
	const leave = ({ target }: Event) => {
		if (!trigger?.contains(target as Node)) wait.abort();
	};
	document.addEventListener("pointerdown", leave, { capture: true, signal });
	document.addEventListener("focusin", leave, { capture: true, signal });
	load()
		.then(
			() => {
				if (!signal.aborted) open();
			},
			() => {
				if (!signal.aborted) void offerReload(reload);
			},
		)
		.finally(() => wait.abort());
	return wait;
}

/** Lets the visitor decide about the reload, because a draft of their feedback does not survive it. */
async function offerReload(reload: () => void): Promise<void> {
	const toast = await loadToast();
	if (toast !== null) {
		toast.error("This part of the page did not load.", {
			action: { label: "Load the page again", onClick: reload },
			duration: 10_000,
			// A second failed press replaces the toast of the first one.
			id: "failed-popup",
		});
		return;
	}
	// The feedback panel imports the toast directly. Without the toast there is no panel, so no draft gets lost.
	if (navigator.onLine) reload();
}
