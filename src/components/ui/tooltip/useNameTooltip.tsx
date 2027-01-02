import {
	type FocusEvent,
	type KeyboardEvent,
	type PointerEvent,
	type ReactNode,
	type RefObject,
	useEffect,
	useRef,
	useState,
} from "react";

import { pageOnDemand } from "@/lib/pages/pageOnDemand";
import type { NameTooltipProps } from "./name-tooltip";

/** How long the pointer rests before the name shows, in milliseconds. */
const REST = 600;

/** How long the name stays after the pointer leaves, so the pointer can reach it, in milliseconds. */
const GRACE = 150;

const NameTooltip = pageOnDemand<NameTooltipProps>(
	() => import("./name-tooltip"),
);

/** What {@link useNameTooltip} returns. */
export interface NameTooltipParts<T extends HTMLElement> {
	/** The props of the element that the tooltip names. */
	props: {
		ref: RefObject<T | null>;
		onPointerEnter: (event: PointerEvent) => void;
		onPointerLeave: () => void;
		onPointerDown: () => void;
		onKeyDown: (event: KeyboardEvent) => void;
		onFocus: (event: FocusEvent) => void;
		onBlur: () => void;
	};
	/** The tooltip, to draw beside the element. */
	tooltip: ReactNode;
}

/**
 * Shows the name of an icon button in a tooltip, when a mouse rests on it or the keyboard moves the
 * focus to it. The pointer can move onto the name to read it. The code of the tooltip loads at the first use of the page. The button also needs the
 * name as its `aria-label`.
 */
export function useNameTooltip<T extends HTMLElement>(
	name: string,
): NameTooltipParts<T> {
	const ref = useRef<T>(null);
	const timer = useRef<number>(undefined);
	const [isLoaded, setIsLoaded] = useState(false);
	const [isOpen, setIsOpen] = useState(false);

	useEffect(() => () => window.clearTimeout(timer.current), []);

	const open = () => {
		setIsOpen(true);
		// The button keeps its `aria-label`, so it works without the tooltip. The next rest loads it again.
		NameTooltip.load().then(
			() => setIsLoaded(true),
			() => {},
		);
	};
	const close = () => {
		window.clearTimeout(timer.current);
		setIsOpen(false);
	};
	const closeSoon = () => {
		window.clearTimeout(timer.current);
		timer.current = window.setTimeout(close, GRACE);
	};

	return {
		props: {
			ref,
			onPointerEnter: ({ pointerType }) => {
				// A finger does not rest on a button before it presses.
				if (pointerType === "touch") return;
				window.clearTimeout(timer.current);
				timer.current = window.setTimeout(open, REST);
			},
			onPointerLeave: closeSoon,
			onPointerDown: close,
			onKeyDown: ({ key }) => {
				if (key === "Enter" || key === " ") close();
			},
			onFocus: ({ currentTarget }) => {
				if (currentTarget.matches(":focus-visible")) open();
			},
			onBlur: close,
		},
		tooltip: isLoaded && (
			<NameTooltip
				name={name}
				anchor={ref}
				open={isOpen}
				onClose={close}
				onPointerEnter={() => window.clearTimeout(timer.current)}
				onPointerLeave={closeSoon}
			/>
		),
	};
}
