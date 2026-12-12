import type * as React from "react";

import { cn } from "@/lib/utils";
import { ApexMark } from "./apex-mark";
import { type LogoFinish, resolveFinish } from "./finish";

/**
 * How the mark and the name sit together:
 * - `mark`: the mark alone, with its steps.
 * - `stacked`: the mark over the name, without its steps. The name takes the place of the base.
 * - `inline`: the mark beside the name, with its steps.
 */
export type LogoArrangement = "mark" | "stacked" | "inline";

/**
 * How the mark moves:
 * - `none`: it stands still.
 * - `build`: the steps draw out, the pillars rise, then the roof closes. It plays on each mount, so the caller limits it to once per visit.
 * - `hover`: the roof lifts, the pillars grow, and the steps settle while the mark or its link is hovered or focused.
 */
export type LogoMotion = "none" | "build" | "hover";

/** The props of {@link Logo}. */
export interface LogoProps
	extends Omit<React.ComponentProps<"span">, "children" | "role"> {
	/** How the mark and the name sit together. Defaults to `mark`. */
	arrangement?: LogoArrangement;
	/** How the mark is filled. Defaults to `metal`. Below 32 px a metal mark renders flat. */
	finish?: LogoFinish;
	/** The width of the mark, in pixels. The name scales with it. Defaults to 40. */
	size?: number;
	/** How the mark moves. Defaults to `none`. Every motion stays still under reduced motion. */
	motion?: LogoMotion;
	/** The accessible name of the logo. Defaults to `"Arkadic"`. */
	label?: string;
}

const WORDMARK_FINISH_CLASS: Readonly<Record<LogoFinish, string>> = {
	metal: "apex-wordmark-metal",
	flat: "text-brand-flat",
	text: "",
};

const MOTION_CLASS: Readonly<Record<LogoMotion, string>> = {
	none: "",
	build: "apex-build",
	hover: "apex-hover",
};

/** The size of the name relative to the width of the mark, per arrangement. */
const WORDMARK_SCALE: Readonly<
	Record<Exclude<LogoArrangement, "mark">, number>
> = {
	stacked: 0.3,
	inline: 0.5,
};

/**
 * Returns the space between the mark and the name, in pixels. The mark alone
 * has no gap.
 *
 * @param arrangement - How the mark and the name sit together.
 * @param size - The width of the mark, in pixels.
 */
export function arrangementGap(
	arrangement: LogoArrangement,
	size: number,
): number | undefined {
	if (arrangement === "mark") {
		return undefined;
	}
	return Math.round(size * (arrangement === "stacked" ? 0.14 : 0.3));
}

/**
 * `Logo` is the Arkadic brand: the apex mark, alone or with the name ARKADIC.
 * Use it wherever the brand appears, so every page shows the mark the same way.
 *
 * The metal finish follows the theme: champagne on dark, deep champagne on
 * light. The name uses the same finish as the mark, in `font-classic`, weight
 * 500, capitals, letter spacing 0.18 em.
 *
 * The whole logo is one image to assistive technology, named by `label`.
 * Wrap it in a link for the home link of a header, and give it
 * `motion="hover"` there.
 *
 * @param props - See {@link LogoProps}.
 */
export function Logo({
	arrangement = "mark",
	finish = "metal",
	size = 40,
	motion = "none",
	label = "Arkadic",
	className,
	style,
	...props
}: LogoProps) {
	const markFinish = resolveFinish(finish, size);
	const gap = arrangementGap(arrangement, size);

	return (
		<span
			data-slot="logo"
			role="img"
			aria-label={label}
			className={cn(
				"inline-flex items-center",
				arrangement === "stacked" && "flex-col",
				MOTION_CLASS[motion],
				className,
			)}
			{...props}
			style={{ gap, ...style }}
		>
			<ApexMark
				width={size}
				finish={markFinish}
				withSteps={arrangement !== "stacked"}
			/>
			{arrangement !== "mark" && (
				<span
					aria-hidden="true"
					className={cn(
						"font-classic font-medium uppercase leading-none tracking-[0.18em]",
						arrangement === "stacked" && "ps-[0.18em]",
						WORDMARK_FINISH_CLASS[markFinish],
					)}
					style={{ fontSize: Math.round(size * WORDMARK_SCALE[arrangement]) }}
				>
					Arkadic
				</span>
			)}
		</span>
	);
}
