import type { RefObject } from "react";

import { Tooltip, TooltipContent } from "./tooltip";

/** The props of {@link NameTooltip}. */
export interface NameTooltipProps {
	name: string;
	/** The element that the tooltip names. */
	anchor: RefObject<HTMLElement | null>;
	open: boolean;
	/** Runs when the Escape key closes the tooltip. */
	onClose: () => void;
	/** Runs when the pointer moves onto the name. */
	onPointerEnter: () => void;
	onPointerLeave: () => void;
}

/** A tooltip that shows `name` at an element that another component draws. */
export default function NameTooltip({
	name,
	anchor,
	open,
	onClose,
	onPointerEnter,
	onPointerLeave,
}: NameTooltipProps) {
	return (
		<Tooltip open={open} onOpenChange={(next) => !next && onClose()}>
			<TooltipContent
				anchor={anchor}
				onPointerEnter={onPointerEnter}
				onPointerLeave={onPointerLeave}
			>
				{name}
			</TooltipContent>
		</Tooltip>
	);
}
