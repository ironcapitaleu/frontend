/**
 * How the mark is filled:
 * - `metal`: the diagonal gradient of the theme's metal, champagne in dark and deep champagne in light.
 * - `flat`: the flat color of the theme's metal.
 * - `text`: the current text color, for flat black on light and white on dark.
 */
export type LogoFinish = "metal" | "flat" | "text";

/** The smallest mark width, in pixels, at which the metal gradient still reads. */
export const MIN_METAL_WIDTH = 32;

/**
 * Picks the finish the mark renders at a given width. A metal mark narrower
 * than {@link MIN_METAL_WIDTH} renders flat, because a gradient does not read
 * at that size. Every other finish stays as asked.
 *
 * @param finish - The finish the caller asks for.
 * @param width - The width of the mark, in pixels.
 * @returns The finish to render.
 */
export function resolveFinish(finish: LogoFinish, width: number): LogoFinish {
	if (finish === "metal" && width < MIN_METAL_WIDTH) {
		return "flat";
	}
	return finish;
}
