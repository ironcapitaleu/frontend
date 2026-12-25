// Draws the image of the link preview as a PNG: the mark beside the name, with
// its steps, paper on dark.
//
// Run `npm run brand:link-preview`. It writes `public/link-preview.png`, 1200 by 630 px, the size
// that `index.html` states. The image shows no figure, so it never goes out of date.
//
// A network can keep an old image in its cache. If the image changes, give it a new name here and
// in `index.html`.

import { readFileSync, writeFileSync } from "node:fs";

import { chromium } from "playwright";

import {
	APEX_STEP_PARTS,
	APEX_UPPER_PARTS,
	APEX_VIEW_BOX,
	INLINE_GAP_SCALE,
	INLINE_NAME_SCALE,
} from "../src/components/ui/logo/geometry";

const OUTPUT = "public/link-preview.png";
const FONT =
	"node_modules/@fontsource-variable/playfair-display/files/playfair-display-latin-wght-normal.woff2";
const SIZE = { width: 1200, height: 630 };

/** `--background` and `--foreground` of the dark theme in `src/index.css`. */
const BACKGROUND = "oklch(0.15 0 0)";
const FOREGROUND = "oklch(0.967 0 0)";

/** The width of the mark. The gap and the name keep the proportions of the inline `Logo`. */
const MARK_WIDTH = 270;
const GAP = Math.round(MARK_WIDTH * INLINE_GAP_SCALE);
const NAME_SIZE = Math.round(MARK_WIDTH * INLINE_NAME_SCALE);

const { x, y, width, height } = APEX_VIEW_BOX;
const paths = [...APEX_UPPER_PARTS, ...APEX_STEP_PARTS]
	.map(({ d }) => `<path d="${d}"/>`)
	.join("");
const font = readFileSync(FONT).toString("base64");

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: SIZE });
await page.setContent(`
<style>
	@font-face { font-family: Name; font-weight: 400 900; src: url(data:font/woff2;base64,${font}); }
	body {
		margin: 0; height: 100vh; display: flex; align-items: center;
		justify-content: center; gap: ${GAP}px; background: ${BACKGROUND}; color: ${FOREGROUND};
	}
	span { font: 500 ${NAME_SIZE}px/1 Name; }
</style>
<svg viewBox="${x} ${y} ${width} ${height}" width="${MARK_WIDTH}" fill="currentColor">${paths}</svg>
<span>Arkadic</span>`);
await page.evaluate(() => document.fonts.ready);
writeFileSync(OUTPUT, await page.screenshot());
await browser.close();
console.log(OUTPUT);
