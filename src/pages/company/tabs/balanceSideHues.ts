/** A side of the balance sheet that keeps one color in every card. */
export type BalanceSide = "assets" | "liabilities" | "equity";

/**
 * The chart color of each side of the balance sheet, as a CSS custom
 * property: the assets in `chart-1` navy blue, the liabilities in `chart-4`
 * plum, and the equity in `chart-2` teal. Cards 1.4, 2.3, 5.2 and 5.3 take
 * these, so a side keeps its color from card to card.
 */
export const SIDE_HUES: Readonly<Record<BalanceSide, string>> = {
	assets: "--chart-1",
	liabilities: "--chart-4",
	equity: "--chart-2",
};

/** A chart color as a CSS custom property, and its share in a mix with the card. */
export interface PartHue {
	readonly hue: string;
	readonly share: number;
}

/**
 * The colors of the parts of a side in the bars of card 5.2 and in the ring
 * of card 5.3, so a part keeps its color in both. The first part takes the
 * color of the side, and
 * no part takes the color of another side. The three current liabilities
 * take shades of plum, and the two non-current liabilities shades of ochre.
 * `src/index.css.test.ts` checks each pair of neighbors.
 */
export const SIDE_PART_HUES: Readonly<
	Record<Exclude<BalanceSide, "assets">, readonly PartHue[]>
> = {
	liabilities: [
		{ hue: "--chart-4", share: 100 },
		{ hue: "--chart-4", share: 65 },
		{ hue: "--chart-4", share: 30 },
		{ hue: "--chart-3", share: 100 },
		{ hue: "--chart-3", share: 35 },
	],
	equity: [
		{ hue: "--chart-2", share: 100 },
		{ hue: "--chart-2", share: 55 },
		{ hue: "--chart-5", share: 100 },
	],
};

/** Returns the CSS color of `part`: the hue alone, or mixed with the card. */
export function partHueColor({ hue, share }: PartHue): string {
	return share === 100
		? `var(${hue})`
		: `color-mix(in oklab, var(${hue}) ${share}%, var(--card))`;
}
