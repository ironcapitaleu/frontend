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
}

/** A tooltip that shows `name` at an element that another component draws. */
export default function NameTooltip({
	name,
	anchor,
	open,
	onClose,
}: NameTooltipProps) {
	return (
		<Tooltip open={open} onOpenChange={(next) => !next && onClose()}>
			<TooltipContent anchor={anchor}>{name}</TooltipContent>
		</Tooltip>
	);
}
