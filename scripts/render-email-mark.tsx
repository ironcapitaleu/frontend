// Draws the stone mark of the emails as a PNG with a clear background.
//
// Run `npm run emails:mark`. It writes `public/email/mark-stone.png`: the apex
// mark with its steps in `EMAIL_COLORS.stone`, 44 px wide at three times its
// size, so it stays sharp on a phone. Email apps do not show SVG, so the mark
// travels as this picture.

import { writeFileSync } from "node:fs";

import { chromium } from "playwright";

import {
	APEX_STEP_PARTS,
	APEX_UPPER_PARTS,
	APEX_VIEW_BOX,
} from "../src/components/ui/logo/geometry";
import { EMAIL_COLORS } from "../src/emails/EmailFrame";
import { EMAIL_MARK_SIZE } from "../src/emails/EmailSignature";

const OUTPUT = "public/email/mark-stone.png";
const SCALE = 3;

const { x, y, width, height } = APEX_VIEW_BOX;
const paths = [...APEX_UPPER_PARTS, ...APEX_STEP_PARTS]
	.map(({ d }) => `<path d="${d}"/>`)
	.join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}" width="${EMAIL_MARK_SIZE.width}" height="${EMAIL_MARK_SIZE.height}" fill="${EMAIL_COLORS.stone}">${paths}</svg>`;

const browser = await chromium.launch();
const page = await browser.newPage({
	viewport: EMAIL_MARK_SIZE,
	deviceScaleFactor: SCALE,
});
await page.setContent(
	`<body style="margin:0;background:transparent">${svg}</body>`,
);
writeFileSync(
	OUTPUT,
	await page.locator("svg").screenshot({ omitBackground: true }),
);
await browser.close();
console.log(OUTPUT);
