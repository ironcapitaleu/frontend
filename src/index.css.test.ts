import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { EMAIL_COLORS } from "./emails/EmailFrame";
import { PART_HUES, STRONGEST_SHARE } from "./pages/company/tabs/balanceCards";
import {
	type PartHue,
	SIDE_PART_HUES,
} from "./pages/company/tabs/balanceSideHues";

/**
 * Guards the color tokens of `src/index.css` in both themes, so a changed
 * value that breaks contrast or color-blind safety fails CI. The checks and
 * their thresholds follow DESIGN.md §3:
 *
 * - each chart color reaches 3:1 on `background` and on `popover`,
 * - each neighbor pair in the chart order, each pair of sides that the
 *   balance sheet cards draw side by side, and each pair of neighbor parts of
 *   a side in card 5.2, stays at least ΔE 8 apart for protan and deutan
 *   readers, and at least ΔE 15 apart for normal vision,
 * - each text ink reaches 4.5:1 on `background` and on `muted`, and each ink
 *   of a table row also on `stripe`, the fill of a striped row, and on
 *   `accent`, the fill of the selected row,
 * - `foreground` text reaches 4.5:1 on each fill of card 2.3 at its strongest,
 *   each hue of a part mixed into `card` at `STRONGEST_SHARE`,
 * - the icon color of each kind of feedback reaches 3:1 on `popover`,
 * - the `warning` fill of a meter reaches 3:1 on `card` and on `muted`, its track,
 * - the table `stripe` reaches 1.1:1 on `background`, so a striped row reads
 *   apart from a plain one,
 * - `destructive` text reaches 4.5:1 on `popover`, and on each tinted fill a
 *   component lays under it (`bg-destructive/5`), blended over the surface the
 *   component sits on, as the browser blends it,
 * - the resting ring of the `SearchBar` reaches 3:1 on `background`, at the
 *   opacity it has in each theme, and each stop of its focused flow reaches 3:1,
 * - the two fills of the favicon stay within ΔE 2 of `foreground` in each theme,
 * - the ink, muted and border hex of the emails stay within ΔE 2 of their light
 *   tokens.
 *
 * ΔE is the distance in OKLab, times 100. Color-blind vision is simulated with
 * the Machado, Oliveira and Fernandes (2009) matrices at severity 1.0.
 */

type Linear = readonly [number, number, number];
type Tokens = ReadonlyMap<string, Linear>;
type Pair = readonly [string, string];

const CSS = readFileSync("src/index.css", "utf8");
const THEMES: Record<"light" | "dark", Tokens> = {
	light: tokensOf(blockAfter(":root,\n.light {")),
	dark: tokensOf(blockAfter(".dark {")),
};
const CHARTS = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"];
/** Each hue a part of card 2.3 takes, with `chart-5` for a key without one. */
const BALANCE_PART_HUES = [
	...new Set([...Object.values(PART_HUES), "--chart-5"]),
].map((hue) => hue.slice(2));
/**
 * The pairs that sit side by side in the balance sheet cards out of the chart
 * order: the assets in `chart-1` against the liabilities in `chart-4`, and
 * the liabilities against the equity in `chart-2`.
 */
const BALANCE_SIDE_PAIRS: readonly Pair[] = [
	["chart-1", "chart-4"],
	["chart-4", "chart-2"],
];
/**
 * Each pair of parts that touch in card 5.2 or in the ring of card 5.3, with
 * a name for the test. The parts of a side touch in order. The ring closes, so
 * the last part of each side also touches the first part of the other side,
 * which is the color of that side when it is closed.
 */
const PART_NEIGHBORS: readonly (readonly [string, PartHue, PartHue])[] = [
	...Object.entries(SIDE_PART_HUES).flatMap(([side, hues]) =>
		hues
			.slice(1)
			.map(
				(hue, index) =>
					[`${side} part ${index}`, hues[index] as PartHue, hue] as const,
			),
	),
	[
		"last liabilities part and the equity",
		SIDE_PART_HUES.liabilities.at(-1) as PartHue,
		SIDE_PART_HUES.equity[0] as PartHue,
	],
	[
		"last equity part and the liabilities",
		SIDE_PART_HUES.equity.at(-1) as PartHue,
		SIDE_PART_HUES.liabilities[0] as PartHue,
	],
];
const NEIGHBORS = [
	...CHARTS.slice(1).map((chart, index): Pair => [CHARTS[index], chart]),
	...BALANCE_SIDE_PAIRS,
];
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
	["destructive", "popover"] as Pair,
	["primary-foreground", "primary"] as Pair,
];
/** The accent as a focus ring or a mark, which needs 3:1 on the surfaces it sits on. */
const ACCENT_MARKS: Pair[] = [
	["ring", "background"],
	["ring", "popover"],
	["primary", "background"],
	["primary", "accent"],
];
/** The icon colors of the kinds of feedback, which need 3:1 on the panel and the composer. */
const KIND_MARKS: Pair[] = [
	["feedback-data", "popover"],
	["feedback-bug", "popover"],
	["feedback-idea", "popover"],
];

/** The fill of a meter near its limit, which needs 3:1 on the card and on its track. */
const WARNING_MARKS: Pair[] = [
	["warning", "card"],
	["warning", "muted"],
];

/**
 * The surfaces under each source file that tints a fill with `destructive`.
 * A file under `src` that tints one and is missing here fails the test, so a
 * new tint gets its contrast check. A listed file with no tint fails too, so
 * the list names only what the test checks.
 */
const DESTRUCTIVE_FILL_SURFACES: Readonly<Record<string, readonly string[]>> = {
	"src/components/ui/dropdown-menu/dropdown-menu.tsx": ["popover"],
	"src/components/ui/menubar/menubar.tsx": ["popover"],
};
const SOURCE_FILES = readdirSync("src", { recursive: true })
	.map((path) => `src/${path}`)
	.filter((path) => /(?<!\.stories|\.test)\.tsx?$/.test(path));
const TINTING_FILES = SOURCE_FILES.filter((path) =>
	readFileSync(path, "utf8").includes("bg-destructive/"),
);
/** Each tint as `[file, percent, surface]`, checked in both themes. */
const DESTRUCTIVE_FILLS = Object.entries(DESTRUCTIVE_FILL_SURFACES).flatMap(
	([file, surfaces]) =>
		tintsIn(readFileSync(file, "utf8")).flatMap((percent) =>
			surfaces.map((surface) => [file, percent, surface] as const),
		),
);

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

		/** `part` as the browser mixes it: in OKLab, with the card. */
		const partColor = ({ hue, share }: PartHue): Linear =>
			share === 100
				? color(hue.slice(2))
				: mixOklab(color(hue.slice(2)), color("card"), share / 100);

		it.each(PART_NEIGHBORS)(
			"should keep the %s apart from the next part for every reader",
			(_name, firstHue, secondHue) => {
				const first = partColor(firstHue);
				const second = partColor(secondHue);
				const expectedResult = { normal: true, colorBlind: true };

				const result = {
					normal: deltaE(first, second) >= 15,
					colorBlind:
						Math.min(
							deltaE(simulate(first, "protan"), simulate(second, "protan")),
							deltaE(simulate(first, "deutan"), simulate(second, "deutan")),
						) >= 8,
				};

				expect(result).toEqual(expectedResult);
			},
		);

		it.each([...ACCENT_MARKS, ...KIND_MARKS, ...WARNING_MARKS])(
			"should reach 3:1 when %s sits on %s",
			(mark, surface) => {
				const expectedResult = 3;

				const result = contrast(color(mark), color(surface));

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

		it.each(BALANCE_PART_HUES)(
			"should reach 4.5:1 when foreground text sits on the strongest part of card 2.3 in %s",
			(hue) => {
				const expectedResult = 4.5;

				const fill = mixOklab(color(hue), color("card"), STRONGEST_SHARE / 100);
				const result = contrast(color("foreground"), fill);

				expect(result).toBeGreaterThanOrEqual(expectedResult);
			},
		);

		it.each(DESTRUCTIVE_FILLS)(
			"should reach 4.5:1 when destructive text in %s sits on its %s percent fill over %s",
			(_file, percent, surface) => {
				const expectedResult = 4.5;

				const fill = blend(color("destructive"), color(surface), percent / 100);
				const result = contrast(color("destructive"), fill);

				expect(result).toBeGreaterThanOrEqual(expectedResult);
			},
		);
	},
);

const SEARCH_BAR = readFileSync("src/components/SearchBar.tsx", "utf8");
/** The classes of the resting `SearchBar` ring, the element that paints `bg-search-ring`. */
function searchRingClasses(source: string): string[] {
	const classes = [...source.matchAll(/className="([^"]*)"/g)]
		.map((match) => match[1].split(/\s+/))
		.find((list) => list.includes("bg-search-ring"));
	if (!classes)
		throw new Error("[MissingClass] No element paints bg-search-ring");
	const unread = classes.find(
		(name) => /(^|:)opacity-/.test(name) && !/^(dark:)?opacity-\d+$/.test(name),
	);
	if (unread)
		throw new Error(
			`[UnexpectedClass] The ring opacity is not in the opacity-NN form, Input: '${unread}'`,
		);
	return classes;
}

/** The opacity that the `opacity-NN` class with the given prefix sets, or null if the list has none. */
function opacityIn(
	classes: readonly string[],
	prefix: "" | "dark:",
): number | null {
	const value = classes
		.map((name) => new RegExp(`^${prefix}opacity-(\\d+)$`).exec(name)?.[1])
		.find((match) => match !== undefined);
	return value === undefined ? null : Number(value) / 100;
}

const SEARCH_RING = searchRingClasses(SEARCH_BAR);
/** The opacity of the resting `SearchBar` ring in each theme, read from its classes. */
const SEARCH_RING_ALPHA = {
	light: opacityIn(SEARCH_RING, "") ?? 1,
	dark: opacityIn(SEARCH_RING, "dark:") ?? opacityIn(SEARCH_RING, "") ?? 1,
} as const;

describe("light scope", () => {
	it("should end the dark variant inside a light scope and at print when the dark variant is declared", () => {
		const expectedResult =
			"@custom-variant dark {\n\t@media screen {\n\t\t&:is(.dark *):not(.light *) {";

		const result = CSS;

		expect(result).toContain(expectedResult);
	});
});

describe("search ring", () => {
	it.each(["light", "dark"] as const)(
		"should reach 3:1 when the resting ring sits on the %s background",
		(theme) => {
			const surface = THEMES[theme].get("background");
			const ring = THEMES[theme].get("search-ring");
			if (!surface || !ring)
				throw new Error(
					`[MissingToken] No --background or --search-ring in ${theme}`,
				);

			const expectedResult = 3;

			const result = contrast(
				blend(ring, surface, SEARCH_RING_ALPHA[theme]),
				surface,
			);

			expect(result).toBeGreaterThanOrEqual(expectedResult);
		},
	);

	it.each(
		(["light", "dark"] as const).flatMap((theme) =>
			["search-flow-1", "search-flow-2", "search-flow-3"].map(
				(stop) => [theme, stop] as const,
			),
		),
	)(
		"should reach 3:1 when the %s focused ring shows %s on the background",
		(theme, stop) => {
			const surface = THEMES[theme].get("background");
			const flow = THEMES[theme].get(stop);
			if (!surface || !flow)
				throw new Error(
					`[MissingToken] No --background or --${stop} in ${theme}`,
				);

			const expectedResult = 3;

			const result = contrast(flow, surface);

			expect(result).toBeGreaterThanOrEqual(expectedResult);
		},
	);
});

describe("favicon", () => {
	const svg = readFileSync("public/icon.svg", "utf8");
	const [light, dark] = [...svg.matchAll(/fill:(#[0-9A-Fa-f]{6})/g)].map(
		([, hex]) => linearFromHex(hex),
	);

	it.each([
		["light", () => light],
		["dark", () => dark],
	] as const)(
		"should match the foreground token when the browser is %s",
		(theme, favicon) => {
			const value = THEMES[theme].get("foreground");
			if (!value) throw new Error("[MissingToken] No --foreground");

			const expectedResult = 2;

			const result = deltaE(favicon(), value);

			expect(result).toBeLessThan(expectedResult);
		},
	);
});

/** Converts a `#RRGGBB` color to linear sRGB. */
function linearFromHex(hex: string): Linear {
	const channel = (start: number) =>
		decode(Number.parseInt(hex.slice(start, start + 2), 16) / 255);
	return [channel(1), channel(3), channel(5)];
}

describe("email colors", () => {
	it.each([
		["ink", "foreground"],
		["muted", "muted-foreground"],
		["border", "border"],
	] as const)(
		"should stay within ΔE 2 of its light token when the email draws its %s color",
		(key, token) => {
			const value = THEMES.light.get(token);
			if (!value) throw new Error(`[MissingToken] No --${token} in light`);

			const expectedResult = 2;

			const result = deltaE(linearFromHex(EMAIL_COLORS[key]), value);

			expect(result).toBeLessThan(expectedResult);
		},
	);
});

describe("destructive fills", () => {
	it("should list the surfaces of every source file that tints a fill with destructive", () => {
		const expectedResult: string[] = [];

		const result = TINTING_FILES.filter(
			(path) => !(path in DESTRUCTIVE_FILL_SURFACES),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should list only files that tint a fill with destructive", () => {
		const expectedResult: string[] = [];

		const result = Object.keys(DESTRUCTIVE_FILL_SURFACES).filter(
			(path) => !TINTING_FILES.includes(path),
		);

		expect(result).toEqual(expectedResult);
	});
});

/** Each distinct percent of a `bg-destructive/<percent>` class in `source`. */
function tintsIn(source: string): number[] {
	const percents = [...source.matchAll(/bg-destructive\/(\d+)/g)].map(
		([, percent]) => Number(percent),
	);
	return [...new Set(percents)];
}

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

/**
 * `fill` at `alpha` over `surface`, mixed in gamma-encoded sRGB as the browser
 * composites a translucent background.
 */
function blend(fill: Linear, surface: Linear, alpha: number): Linear {
	const mix = (index: 0 | 1 | 2) =>
		decode(alpha * encode(fill[index]) + (1 - alpha) * encode(surface[index]));
	return [mix(0), mix(1), mix(2)];
}

/** Gamma-encodes one linear sRGB channel. */
function encode(channel: number): number {
	return channel <= 0.0031308
		? 12.92 * channel
		: 1.055 * channel ** (1 / 2.4) - 0.055;
}

/** Decodes one gamma-encoded sRGB channel to linear. */
function decode(channel: number): number {
	return channel <= 0.04045
		? channel / 12.92
		: ((channel + 0.055) / 1.055) ** 2.4;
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

/** `first` at `share` mixed with `second` in OKLab, as CSS `color-mix(in oklab, …)` does. */
function mixOklab(first: Linear, second: Linear, share: number): Linear {
	const a = oklab(first);
	const b = oklab(second);
	const [lightness, greenRed, blueYellow] = [0, 1, 2].map(
		(index) =>
			share * (a[index] as number) + (1 - share) * (b[index] as number),
	) as [number, number, number];
	return linearFromOklab(lightness, greenRed, blueYellow);
}

/** Converts OKLab to linear sRGB, clamped to the sRGB gamut. */
function linearFromOklab(lightness: number, a: number, b: number): Linear {
	const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
	return clamp([
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
	]);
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

/** The CSS with each `@media (hover: hover)` block cut out. */
function outsideHoverMedia(source: string): string {
	const opener = "@media (hover: hover) {";
	let rest = source;
	let start = rest.indexOf(opener);
	while (start !== -1) {
		let depth = 0;
		let end = start + opener.length - 1;
		do {
			if (rest[end] === "{") depth += 1;
			if (rest[end] === "}") depth -= 1;
			end += 1;
		} while (depth > 0 && end < rest.length);
		rest = rest.slice(0, start) + rest.slice(end);
		start = rest.indexOf(opener);
	}
	return rest;
}

describe("logo hover", () => {
	it("should keep each hover rule of the mark inside a hover media query when the rule targets the apex mark", () => {
		const expectedResult: string[] = [];

		const result =
			outsideHoverMedia(CSS.replace(/\/\*[\s\S]*?\*\//g, "")).match(
				/[^{}]*:hover[^{}]*\.apex-hover[^{}]*\{|[^{}]*\.apex-hover:hover[^{}]*\{/g,
			) ?? [];

		expect(result).toEqual(expectedResult);
	});

	it("should lift the mark when its link or the mark is pressed", () => {
		const expectedResult = true;

		const result =
			/:where\([^)]*a:active, button:active\)\s*\.apex-hover,\s*\.apex-hover:active\s*\{\s*--apex-lift: 1;/.test(
				CSS,
			);

		expect(result).toBe(expectedResult);
	});

	it("should move every part of the mark by the lift when the lift is set", () => {
		const expectedResult = [
			".apex-roof",
			":is(.apex-p1, .apex-p3)",
			".apex-p2",
			".apex-s1",
			".apex-s2",
		];

		const result = expectedResult.filter((part) =>
			new RegExp(
				`\\.apex-hover ${part.replace(/[.()|]/g, "\\$&")} \\{\\s*transform: [^;]*var\\(--apex-lift, 0\\)`,
			).test(CSS),
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("text fields", () => {
	it("should disable contextual alternates when the text sits in an input or a textarea", () => {
		const expectedResult = true;

		const result =
			/input,\s*textarea\s*\{\s*font-variant-ligatures: no-contextual;/.test(
				CSS.replace(/\/\*[\s\S]*?\*\//g, ""),
			);

		expect(result).toBe(expectedResult);
	});
});
