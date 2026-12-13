import type * as React from "react";

import { cn } from "@/lib/utils";
import {
	APEX_STEP_PARTS,
	APEX_UPPER_PARTS,
	APEX_UPPER_VIEW_BOX,
	APEX_VIEW_BOX,
} from "./geometry";

/** The props of {@link ApexMark}. */
export interface ApexMarkProps
	extends Omit<React.ComponentProps<"svg">, "width" | "height" | "fill"> {
	/** The width of the mark, in pixels. The height follows the shape. */
	width: number;
	/** Whether the mark stands on its two steps. */
	withSteps?: boolean;
}

/**
 * `ApexMark` draws the bare apex mark as an SVG: the roof, the three pillars
 * and, by default, the two steps. It is decorative (`aria-hidden`), so the
 * component around it names it. `Logo` and `BrandLoader` build on it.
 *
 * The mark is flat ink: it fills with the text color, so it is black on light
 * and white on dark, and a caller tints it with a text color class. The SVG
 * does not clip to its view box, so the hover motion can move a part past its
 * edge.
 */
export function ApexMark({
	width,
	withSteps = true,
	className,
	...props
}: ApexMarkProps) {
	const box = withSteps ? APEX_VIEW_BOX : APEX_UPPER_VIEW_BOX;
	const height = Math.round((width * box.height) / box.width);
	const parts = withSteps
		? [...APEX_UPPER_PARTS, ...APEX_STEP_PARTS]
		: APEX_UPPER_PARTS;

	return (
		<svg
			data-slot="apex-mark"
			aria-hidden="true"
			focusable="false"
			viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
			width={width}
			height={height}
			fill="currentColor"
			className={cn("apex-mark shrink-0 overflow-visible", className)}
			{...props}
		>
			{parts.map(({ className: partClass, d }) => (
				<path key={partClass} className={partClass} d={d} />
			))}
		</svg>
	);
}
