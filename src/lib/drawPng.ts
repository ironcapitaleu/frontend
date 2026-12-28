import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";

/**
 * Draws a React element as a PNG image. The page uses {@link drawPng}. A test
 * passes a fake to arrange a browser that cannot draw.
 */
export type PngCamera = (picture: ReactElement) => Promise<Blob>;

/** Error indicating that a chart did not draw, so no image of it exists. */
export class FailedChartDrawing extends Error {
	constructor() {
		super("[FailedChartDrawing] The chart did not draw in time");
		this.name = "FailedChartDrawing";
	}
}

/** The pixels of the image per CSS pixel. */
const SCALE = 2;
/** The longest wait for a chart to draw, in milliseconds. */
const DRAW_TIMEOUT_MS = 10_000;

/**
 * Draws `picture` in its own React root off the screen, and returns it as a PNG
 * image with two pixels per CSS pixel. The picture takes the theme and the
 * fonts of the page. It reads no React context of the page, and a later change
 * of the page does not change it. The browser makes the image, and nothing
 * leaves the page. The image library loads on the first call.
 *
 * @throws FailedChartDrawing when the chart in the picture does not draw.
 * @throws Error when the browser cannot make the image.
 */
export const drawPng: PngCamera = async (picture) => {
	const host = document.createElement("div");
	host.setAttribute("aria-hidden", "true");
	host.inert = true;
	host.style.cssText = "position:fixed;top:0;left:-10000px";
	document.body.append(host);
	// The prefix keeps the ids of the hatch patterns apart from those of the page.
	const root = createRoot(host, { identifierPrefix: "png-" });
	try {
		root.render(picture);
		const { domToBlob } = await import("modern-screenshot");
		await chartDrawn(host);
		await document.fonts.ready;
		const [drawn] = host.children;
		return await domToBlob(drawn, {
			scale: SCALE,
			type: "image/png",
			// A height with a fraction leaves the last row of pixels half clear.
			backgroundColor: getComputedStyle(drawn).backgroundColor,
		});
	} finally {
		root.unmount();
		host.remove();
	}
};

/**
 * Waits until the chart in `host` has its axis. Recharts measures its box
 * first, so the axis comes some frames after the render. Two more frames let
 * the labels at the line ends settle.
 */
async function chartDrawn(host: HTMLElement): Promise<void> {
	const deadline = performance.now() + DRAW_TIMEOUT_MS;
	while (host.querySelector(".recharts-cartesian-axis-tick") === null) {
		if (performance.now() > deadline) throw new FailedChartDrawing();
		await nextFrame();
	}
	await nextFrame();
	await nextFrame();
}

function nextFrame(): Promise<unknown> {
	return new Promise((resolve) => requestAnimationFrame(resolve));
}
