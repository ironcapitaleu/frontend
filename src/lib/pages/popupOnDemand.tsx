import {
	type ComponentProps,
	type ComponentType,
	type KeyboardEvent,
	type RefObject,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";

import { openWhenLoaded } from "./openWhenLoaded";
import { pageOnDemand } from "./pageOnDemand";

/** What the button of a popup opens. */
type PopupKind = "menu" | "listbox" | "dialog";

/** What a popup adds to the props of its trigger. */
export interface PopupProps {
	/** Takes the element of the trigger. */
	triggerRef: RefObject<HTMLButtonElement | null>;
}

/**
 * Makes a button with a popup whose code loads at the first use of the page. Before the first press,
 * only the button is there. The first press puts the real popup in place of the button. The popup then
 * gets the same press and opens. {@link openWhenLoaded} says what happens if the visitor moves on or the
 * code does not load. The next press also loads the popup again.
 *
 * @param Trigger - The button. It passes the props of a button on.
 * @param kind - What the button opens. It sets `aria-haspopup` and the keys that open the popup.
 * @param importPopup - Imports the popup together with its button, which must look the same.
 * @param reload - Loads the document again. A test can give another one.
 */
export function popupOnDemand<Props extends object>(
	Trigger: ComponentType<Props & ComponentProps<"button">>,
	kind: PopupKind,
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
			wait.current = openWhenLoaded(
				Popup.load,
				() => setFirstPress(detail),
				button,
				reload,
			);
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
					if (!opensWith(event, kind)) return;
					event.preventDefault();
					open(event.currentTarget, 0);
				}}
			/>
		);
	};
}

/**
 * Whether a key opens a popup of `kind`, next to Enter and Space, which press the button. The arrow
 * keys open a menu and a list. A typed character also opens a list, because a visitor who knows a
 * select types the start of an option.
 */
function opensWith(
	{ key, ctrlKey, metaKey, altKey }: KeyboardEvent,
	kind: PopupKind,
): boolean {
	if (kind === "dialog") return false;
	if (/^Arrow(Up|Down)$/.test(key)) return true;
	const isTyped = key.length === 1 && key !== " ";
	return kind === "listbox" && isTyped && !ctrlKey && !metaKey && !altKey;
}
