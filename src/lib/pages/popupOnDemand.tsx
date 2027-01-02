import {
	type ComponentProps,
	type ComponentType,
	type RefObject,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";

import { loadToast } from "@/components/ui/sonner/loadToast";
import { pageOnDemand } from "./pageOnDemand";

/** What a popup adds to the props of its trigger. */
export interface PopupProps {
	/** Takes the element of the trigger. */
	triggerRef: RefObject<HTMLButtonElement | null>;
}

/**
 * Makes a button with a popup whose code loads at the first use of the page. Before the first press,
 * only the button is there. The first press puts the real popup in place of the button. The popup then
 * gets the same press and opens. If the visitor presses or focuses something else before the code is
 * there, the popup stays closed.
 *
 * If the code does not load, a toast offers to load the document again, because only a new document
 * knows the files of a new release. If the code of the toast does not load either, the document loads
 * again at once, unless the browser is offline. The next press also loads the popup again.
 *
 * @param Trigger - The button. It passes the props of a button on.
 * @param kind - What the button opens, for a screen reader.
 * @param importPopup - Imports the popup together with its button, which must look the same.
 * @param reload - Loads the document again. A test can give another one.
 */
export function popupOnDemand<Props extends object>(
	Trigger: ComponentType<Props & ComponentProps<"button">>,
	kind: "menu" | "dialog",
	importPopup: () => Promise<{ default: ComponentType<Props & PopupProps> }>,
	reload = () => window.location.reload(),
): ComponentType<Props> {
	const Popup = pageOnDemand<Props & PopupProps>(importPopup);

	return function PopupOnDemand(props: Props) {
		/** How often the first press clicked. `0` is a press with the keyboard, and `null` is no press yet. */
		const [firstPress, setFirstPress] = useState<number | null>(null);
		const triggerRef = useRef<HTMLButtonElement>(null);
		const wait = useRef<AbortController | null>(null);

		useEffect(() => () => wait.current?.abort(), []);

		useLayoutEffect(() => {
			if (firstPress === null) return;
			// The button with the focus left the page.
			triggerRef.current?.focus({ preventScroll: true });
			triggerRef.current?.dispatchEvent(
				new MouseEvent("click", {
					bubbles: true,
					cancelable: true,
					detail: firstPress,
				}),
			);
		}, [firstPress]);

		const open = (button: HTMLButtonElement, detail: number) => {
			// A second press before the code is there must not close the popup again.
			if (wait.current?.signal.aborted === false) return;
			const current = new AbortController();
			const { signal } = current;
			wait.current = current;
			const leave = ({ target }: Event) => {
				if (!button.contains(target as Node)) current.abort();
			};
			document.addEventListener("pointerdown", leave, {
				capture: true,
				signal,
			});
			document.addEventListener("focusin", leave, { capture: true, signal });
			Popup.load()
				.then(
					() => {
						if (!signal.aborted) setFirstPress(detail);
					},
					() => {
						if (!signal.aborted) void offerReload(reload);
					},
				)
				.finally(() => current.abort());
		};

		if (firstPress !== null)
			return <Popup {...props} triggerRef={triggerRef} />;
		return (
			<Trigger
				{...props}
				aria-haspopup={kind}
				aria-expanded={false}
				onClick={({ currentTarget, detail }) => open(currentTarget, detail)}
				onKeyDown={(event) => {
					// The arrow keys open a menu, but no dialog.
					if (kind !== "menu" || !/^Arrow(Up|Down)$/.test(event.key)) return;
					event.preventDefault();
					open(event.currentTarget, 0);
				}}
			/>
		);
	};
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
