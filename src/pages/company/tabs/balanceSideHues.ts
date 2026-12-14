/** A side of the balance sheet that keeps one color in every card. */
export type BalanceSide = "assets" | "liabilities" | "equity";

/**
 * The chart color of each side of the balance sheet, as a CSS custom
 * property: the assets in `chart-1` blue, the liabilities in `chart-4` plum,
 * and the equity in `chart-2` teal. Cards 2.3, 5.2 and 5.3 take these, so a
 * side keeps its color from card to card.
 */
export const SIDE_HUES: Readonly<Record<BalanceSide, string>> = {
	assets: "--chart-1",
	liabilities: "--chart-4",
	equity: "--chart-2",
};
