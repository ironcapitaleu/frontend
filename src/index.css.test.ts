import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

/**
 * Guards the color tokens of `src/index.css` in both themes, so a changed
 * value that breaks contrast or color-blind safety fails CI. The checks and
 * their thresholds follow DESIGN.md §3:
 *
 * - each chart color reaches 3:1 on `background` and on `popover`,
 * - each neighbor pair in the chart order stays at least ΔE 8 apart for protan
 *   and deutan readers, and at least ΔE 15 apart for normal vision,
 * - each text ink reaches 4.5:1 on `background` and on `muted`, and each ink
 *   of a table row also on `stripe`, the fill of a striped row, and on
 *   `accent`, the fill of the selected row,
 * - the table `stripe` reaches 1.1:1 on `background`, so a striped row reads
 *   apart from a plain one.
 *
 * ΔE is the distance in OKLab, times 100. Color-blind vision is simulated with
 * the Machado, Oliveira and Fernandes (2009) matrices at severity 1.0.
 */

type Linear = readonly [number, number, number];
type Tokens = ReadonlyMap<string, Linear>;
type Pair = readonly [string, string];

const CSS = readFileSync("src/index.css", "utf8");
const THEMES: Record<"light" | "dark", Tokens> = {
	light: tokensOf(blockAfter(":root {")),
	dark: tokensOf(blockAfter(".dark {")),
};
const CHARTS = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"];
const NEIGHBORS = CHARTS.slice(1).map(
	(chart, index): Pair => [CHARTS[index], chart],
);
const TEXT_INKS = ["muted-foreground", "positive", "negative", "destructive"];
/** `destructive` is not here: no component puts destructive text on `accent`. */
const ROW_INKS = ["muted-foreground", "positive", "negative"];
const TEXT_PAIRS = [
	...TEXT_INKS.flatMap((ink): Pair[] => [
		[ink, "background"],
		[ink, "muted"],
	]),
	...ROW_INKS.flatMap((ink): Pair[] => [
		[ink, "stripe"],
		[ink, "accent"],
	]),
];

const MACHADO: Record<"protan" | "deutan", readonly Linear[]> = {
	protan: [
		[0.152286, 1.052583, -0.204868],
		[0.114503, 0.786281, 0.099216],
		[-0.003882, -0.048116, 1.051998],
	],
	deutan: [
		[0.367322, 0.860646, -0.227968],
		[0.280085, 0.672501, 0.047413],
		[-0.01182, 0.04294, 0.968881],
	],
};

describe.each(Object.keys(THEMES) as ("light" | "dark")[])(
	"%s theme",
	(theme) => {
		const tokens = THEMES[theme];
		const color = (name: string): Linear => {
			const value = tokens.get(name);
			if (!value)
				throw new Error(`[MissingToken] No --${name} in the ${theme} theme`);
			return value;
		};

		it.each(
			CHARTS.flatMap((chart): Pair[] => [
				[chart, "background"],
				[chart, "popover"],
			]),
		)("should reach 3:1 when %s sits on %s", (chart, surface) => {
			const expectedResult = 3;

			const result = contrast(color(chart), color(surface));

			expect(result).toBeGreaterThanOrEqual(expectedResult);
		});

		it.each(NEIGHBORS)(
			"should stay ΔE 8 apart for color-blind readers when %s sits next to %s",
			(first, second) => {
				const expectedResult = 8;

				const result = Math.min(
					deltaE(
						simulate(color(first), "protan"),
						simulate(color(second), "protan"),
					),
					deltaE(
						simulate(color(first), "deutan"),
						simulate(color(second), "deutan"),
					),
				);

				expect(result).toBeGreaterThanOrEqual(expectedResult);
			},
		);

		it.each(NEIGHBORS)(
			"should stay ΔE 15 apart for normal vision when %s sits next to %s",
			(first, second) => {
				const expectedResult = 15;

				const result = deltaE(color(first), color(second));

				expect(result).toBeGreaterThanOrEqual(expectedResult);
			},
		);

		it("should reach 1.1:1 when stripe sits on background", () => {
			const expectedResult = 1.1;

			const result = contrast(color("stripe"), color("background"));

			expect(result).toBeGreaterThanOrEqual(expectedResult);
		});

		it.each(TEXT_PAIRS)(
			"should reach 4.5:1 when %s text sits on %s",
			(ink, surface) => {
				const expectedResult = 4.5;

				const result = contrast(color(ink), color(surface));

				expect(result).toBeGreaterThanOrEqual(expectedResult);
			},
		);
	},
);

/** The text of the first CSS block that opens with `opening`. */
function blockAfter(opening: string): string {
	const start = CSS.indexOf(opening);
	if (start < 0)
		throw new Error(`[MissingBlock] No block opens with '${opening}'`);
	return CSS.slice(start, CSS.indexOf("}", start));
}

/** Each opaque `--name: oklch(L C H)` of a block, in linear sRGB. */
function tokensOf(block: string): Tokens {
	const pattern = /--([\w-]+):\s*oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)/g;
	return new Map(
		[...block.matchAll(pattern)].map(([, name, l, c, h]) => [
			name,
			linearFromOklch(Number(l), Number(c), Number(h)),
		]),
	);
}

/** Converts OKLCH to linear sRGB, clamped to the sRGB gamut. */
function linearFromOklch(
	lightness: number,
	chroma: number,
	hue: number,
): Linear {
	const a = chroma * Math.cos((hue * Math.PI) / 180);
	const b = chroma * Math.sin((hue * Math.PI) / 180);
	const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
	return clamp([
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
	]);
}

/** The WCAG 2 contrast ratio of two colors. */
function contrast(first: Linear, second: Linear): number {
	const [high, low] = [luminance(first), luminance(second)].sort(
		(x, y) => y - x,
	);
	return (high + 0.05) / (low + 0.05);
}

/** The relative luminance of a linear sRGB color. */
function luminance([r, g, b]: Linear): number {
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** How a color looks to a protan or deutan reader. */
function simulate([r, g, b]: Linear, kind: "protan" | "deutan"): Linear {
	const [row1, row2, row3] = MACHADO[kind];
	const apply = ([x, y, z]: Linear) => x * r + y * g + z * b;
	return clamp([apply(row1), apply(row2), apply(row3)]);
}

/** The distance of two colors in OKLab, times 100. */
function deltaE(first: Linear, second: Linear): number {
	const [l1, a1, b1] = oklab(first);
	const [l2, a2, b2] = oklab(second);
	return 100 * Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

/** Converts linear sRGB to OKLab. */
function oklab([r, g, b]: Linear): Linear {
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
	];
}

/** Clamps each channel to the range 0 to 1. */
function clamp([r, g, b]: Linear): Linear {
	const unit = (channel: number) => Math.min(1, Math.max(0, channel));
	return [unit(r), unit(g), unit(b)];
}
