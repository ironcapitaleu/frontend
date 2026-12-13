import type * as React from "react";
import { useId } from "react";

import { cn } from "@/lib/utils";
import type { LogoFinish } from "./finish";
import {
	APEX_STEP_PARTS,
	APEX_UPPER_PARTS,
	APEX_UPPER_VIEW_BOX,
	APEX_VIEW_BOX,
	METAL_STOP_OFFSETS,
} from "./geometry";

/** The props of {@link ApexMark}. */
export interface ApexMarkProps
	extends Omit<React.ComponentProps<"svg">, "width" | "height" | "fill"> {
	/** The width of the mark, in pixels. The height follows the shape. */
	width: number;
	/** The finish the mark renders. The caller has already applied the small-size rule. */
	finish: LogoFinish;
	/** Whether the mark stands on its two steps. */
	withSteps?: boolean;
}

const FILL_BY_FINISH: Readonly<Record<Exclude<LogoFinish, "metal">, string>> = {
	flat: "var(--brand-flat)",
	text: "currentColor",
};

/**
 * `ApexMark` draws the bare apex mark as an SVG: the roof, the three pillars
 * and, by default, the two steps. It is decorative (`aria-hidden`), so the
 * component around it names it. `Logo` and `BrandLoader` build on it.
 *
 * The metal finish fills the mark with a diagonal gradient of the
 * `--brand-metal-*` tokens, which follow the theme. Each mark owns its own
 * gradient id, so many marks on one page do not clash. The SVG does not clip
 * to its view box, so the hover motion can move a part past its edge.
 */
export function ApexMark({
	width,
	finish,
	withSteps = true,
	className,
	...props
}: ApexMarkProps) {
	const gradientId = useId();
	const box = withSteps ? APEX_VIEW_BOX : APEX_UPPER_VIEW_BOX;
	const height = Math.round((width * box.height) / box.width);
	const fill =
		finish === "metal" ? `url(#${gradientId})` : FILL_BY_FINISH[finish];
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
			fill={fill}
			className={cn("apex-mark shrink-0 overflow-visible", className)}
			{...props}
		>
			{finish === "metal" && (
				<defs>
					<linearGradient
						id={gradientId}
						gradientUnits="userSpaceOnUse"
						x1={APEX_VIEW_BOX.x}
						y1={APEX_VIEW_BOX.y}
						x2={APEX_VIEW_BOX.x + APEX_VIEW_BOX.width}
						y2={APEX_VIEW_BOX.y + APEX_VIEW_BOX.height}
					>
						{METAL_STOP_OFFSETS.map((offset, index) => (
							<stop
								key={offset}
								offset={offset}
								stopColor={`var(--brand-metal-${index + 1})`}
							/>
						))}
					</linearGradient>
				</defs>
			)}
			{parts.map(({ className: partClass, d }) => (
				<path key={partClass} className={partClass} d={d} />
			))}
		</svg>
	);
}
