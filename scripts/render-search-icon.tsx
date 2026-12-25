// Draws the icon that a search engine shows beside a result: the mark with its
// steps in stone, on a clear background.
//
// Run `npm run brand:search-icon`. It writes `public/search-icon.png`, 192 by 192 px, the size that
// `index.html` states. Google does not read an SVG icon, and its page can be light or dark, so the
// mark takes stone. A browser takes `public/icon.svg`.

import { writeFileSync } from "node:fs";

import { chromium } from "playwright";

import {
	APEX_STEP_PARTS,
	APEX_UPPER_PARTS,
	APEX_VIEW_BOX,
} from "../src/components/ui/logo/geometry";
import { EMAIL_COLORS } from "../src/emails/EmailFrame";

const OUTPUT = "public/search-icon.png";
const SIZE = 192;

const { x, y, width, height } = APEX_VIEW_BOX;
const paths = [...APEX_UPPER_PARTS, ...APEX_STEP_PARTS]
	.map(({ d }) => `<path d="${d}"/>`)
	.join("");
// The square is as wide as the mark. The SVG centers the mark in it.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}" width="${SIZE}" height="${SIZE}" fill="${EMAIL_COLORS.stone}" style="display:block">${paths}</svg>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
await page.setContent(
	`<body style="margin:0;background:transparent">${svg}</body>`,
);
writeFileSync(OUTPUT, await page.screenshot({ omitBackground: true }));
await browser.close();
console.log(OUTPUT);
