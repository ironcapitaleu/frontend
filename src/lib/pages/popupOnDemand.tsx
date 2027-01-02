import {
	type ComponentProps,
	type ComponentType,
	type RefObject,
	useLayoutEffect,
	useRef,
	useState,
} from "react";

import { pageOnDemand } from "./pageOnDemand";

/** What a popup adds to the props of its trigger. */
export interface PopupProps {
	/** Takes the element of the trigger. */
	triggerRef: RefObject<HTMLButtonElement | null>;
}

/**
 * Makes a button with a popup whose code loads at the first use of the page. Before the first press,
 * only the button is there. The press puts the real popup in its place and passes the press on, so
 * the popup opens as if it was there from the start. If the code does not load, the next press
 * loads it again.
 *
 * @param Trigger - The button. It passes the props of a button on.
 * @param kind - What the button opens, for a screen reader.
 * @param importPopup - Imports the popup together with its button, which must look the same.
 */
export function popupOnDemand<Props extends object>(
	Trigger: ComponentType<Props & ComponentProps<"button">>,
	kind: "menu" | "dialog",
	importPopup: () => Promise<{ default: ComponentType<Props & PopupProps> }>,
): ComponentType<Props> {
	const Popup = pageOnDemand<Props & PopupProps>(importPopup);

	return function PopupOnDemand(props: Props) {
		/** How often the first press clicked. `0` is a press with the keyboard, and `null` is no press yet. */
		const [firstPress, setFirstPress] = useState<number | null>(null);
		const triggerRef = useRef<HTMLButtonElement>(null);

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

		const open = (detail: number) => {
			// A failed load changes nothing, and the next press tries again.
			Popup.load().then(
				// A second press before the code is there must not close the popup again.
				() => setFirstPress((first) => first ?? detail),
				() => {},
			);
		};

		if (firstPress !== null)
			return <Popup {...props} triggerRef={triggerRef} />;
		return (
			<Trigger
				{...props}
				aria-haspopup={kind}
				aria-expanded={false}
				onClick={({ detail }) => open(detail)}
				onKeyDown={(event) => {
					// The arrow keys open a menu, but no dialog.
					if (kind !== "menu" || !/^Arrow(Up|Down)$/.test(event.key)) return;
					event.preventDefault();
					open(0);
				}}
			/>
		);
	};
}
