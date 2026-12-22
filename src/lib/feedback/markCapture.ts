import { MAX_MARK_CAPTURE_BYTES } from "./report";

/**
 * Takes the screenshot of a marked element, or gives `null` when it cannot. The panel uses
 * {@link captureMark}. A test passes a fake, as a test browser cannot draw the page.
 */
export type MarkCamera = (
	element: Element,
	area?: Area,
) => Promise<Blob | null>;

/** A rectangle in CSS pixels of the viewport, as `getBoundingClientRect` gives one. */
export interface Area {
	readonly left: number;
	readonly top: number;
	readonly right: number;
	readonly bottom: number;
}

/** The room around a mark that its screenshot shows, in CSS pixels, so the row and column show. */
export const CROP_MARGIN = { x: 160, y: 90 } as const;
/** The most pixels of the longer side of the screenshot of a mark. */
export const CROP_LONG_SIDE = 1600;
/**
 * The most pixels the browser draws for one mark. Phone browsers give a blank canvas above about
 * 16.7 million pixels, so a large root draws at a smaller scale.
 */
export const MAX_DRAWN_PIXELS = 8_000_000;
/** The longest time a panel waits for the screenshot of a mark, in milliseconds. */
export const MARK_CAPTURE_TIMEOUT_MS = 10_000;

/**
 * Takes a screenshot of a mark: the marked element with room around it, and an outline on the
 * element, as a WebP image or a PNG image where the browser cannot encode WebP. The browser draws
 * the page again from a copy of its elements, so the screenshot needs no permission and leaves
 * out the controls of feedback mode. It runs in the browser only, and loads its library on the
 * first call.
 *
 * @param element - The marked element.
 * @param area - The area the visitor dragged across, in CSS pixels of the viewport. Left out, the
 * screenshot shows the element.
 * @returns The screenshot, or `null` when the browser cannot draw it or it is larger than
 * `MAX_MARK_CAPTURE_BYTES`.
 */
export const captureMark: MarkCamera = async (element, area) => {
	try {
		const markArea = area ?? element.getBoundingClientRect();
		const viewport = {
			left: 0,
			top: 0,
			right: window.innerWidth,
			bottom: window.innerHeight,
		};
		const wanted = clippedArea(grownArea(markArea, CROP_MARGIN), viewport);
		const root = cropRoot(element, wanted);
		const rootArea = root.getBoundingClientRect();
		const crop = clippedArea(wanted, rootArea);
		const scale = drawScale(crop, rootArea, window.devicePixelRatio);
		const { domToCanvas } = await import("modern-screenshot");
		const page = getComputedStyle(document.body);
		const drawn = await domToCanvas(root, {
			scale,
			backgroundColor: page.backgroundColor,
			filter: (node) =>
				!(node instanceof HTMLElement && "feedbackUi" in node.dataset),
		});
		const image = cropped(drawn, rootArea, crop, scale);
		outline(image, markArea, crop, scale, page.color);
		const blob = await encoded(image);
		return blob !== null && blob.size <= MAX_MARK_CAPTURE_BYTES ? blob : null;
	} catch {
		// A page the browser cannot draw, such as one with an image of another site, gets no
		// screenshot. The mark keeps its text.
		return null;
	}
};

/**
 * An area grown by a margin on each side.
 *
 * @param area - The area to grow.
 * @param margin - The room to add on the left and right (`x`), and above and below (`y`).
 */
export function grownArea(
	area: Area,
	margin: { readonly x: number; readonly y: number },
): Area {
	return {
		left: area.left - margin.x,
		top: area.top - margin.y,
		right: area.right + margin.x,
		bottom: area.bottom + margin.y,
	};
}

/**
 * The part of an area that lies inside a bound.
 *
 * @param area - The area to clip.
 * @param bound - The area it must stay inside.
 */
export function clippedArea(area: Area, bound: Area): Area {
	return {
		left: Math.max(area.left, bound.left),
		top: Math.max(area.top, bound.top),
		right: Math.min(area.right, bound.right),
		bottom: Math.min(area.bottom, bound.bottom),
	};
}

/**
 * The scale to draw a crop at: the pixel density of the screen, at most 2, and less when the
 * longer side would pass `CROP_LONG_SIDE`.
 *
 * @param crop - The area of the crop.
 * @param pixelRatio - The pixel density of the screen.
 */
export function cropScale(crop: Area, pixelRatio: number): number {
	const longSide = Math.max(crop.right - crop.left, crop.bottom - crop.top);
	return Math.min(Math.max(pixelRatio, 1), 2, CROP_LONG_SIDE / longSide);
}

/**
 * The scale to draw a root at: the scale of its crop, and less when the root would pass
 * `MAX_DRAWN_PIXELS`.
 *
 * @param crop - The area of the crop.
 * @param rootArea - The area of the element the browser draws.
 * @param pixelRatio - The pixel density of the screen.
 */
export function drawScale(
	crop: Area,
	rootArea: Area,
	pixelRatio: number,
): number {
	const rootPixels =
		(rootArea.right - rootArea.left) * (rootArea.bottom - rootArea.top);
	return Math.min(
		cropScale(crop, pixelRatio),
		Math.sqrt(MAX_DRAWN_PIXELS / rootPixels),
	);
}

/**
 * A screenshot, or `null` when it fails or takes longer than a time limit. A page the browser
 * draws slowly then leaves the mark without a screenshot, and the visitor can still send.
 *
 * @param image - The screenshot on the way.
 * @param timeoutMs - The longest time to wait, in milliseconds.
 */
export function imageWithin(
	image: Promise<Blob | null>,
	timeoutMs: number,
): Promise<Blob | null> {
	return new Promise((resolve) => {
		const timer = setTimeout(() => resolve(null), timeoutMs);
		const settle = (taken: Blob | null) => {
			clearTimeout(timer);
			resolve(taken);
		};
		image.then(settle, () => settle(null));
	});
}

/**
 * The element to draw for a crop: the nearest ancestor that holds the whole area, or `body`. A
 * small root draws fast, as the browser copies each of its elements.
 *
 * @param element - The marked element.
 * @param area - The area the crop wants to show.
 */
export function cropRoot(element: Element, area: Area): Element {
	let current = element.parentElement;
	while (current !== null && current !== document.body) {
		const bound = current.getBoundingClientRect();
		if (
			bound.left <= area.left &&
			bound.top <= area.top &&
			bound.right >= area.right &&
			bound.bottom >= area.bottom
		) {
			return current;
		}
		current = current.parentElement;
	}
	return document.body;
}

function cropped(
	drawn: HTMLCanvasElement,
	rootArea: Area,
	crop: Area,
	scale: number,
): HTMLCanvasElement {
	const width = Math.round((crop.right - crop.left) * scale);
	const height = Math.round((crop.bottom - crop.top) * scale);
	const image = document.createElement("canvas");
	image.width = width;
	image.height = height;
	image
		.getContext("2d")
		?.drawImage(
			drawn,
			(crop.left - rootArea.left) * scale,
			(crop.top - rootArea.top) * scale,
			width,
			height,
			0,
			0,
			width,
			height,
		);
	return image;
}

function outline(
	image: HTMLCanvasElement,
	markArea: Area,
	crop: Area,
	scale: number,
	color: string,
): void {
	const context = image.getContext("2d");
	if (context === null) {
		return;
	}
	context.strokeStyle = color;
	context.lineWidth = 2 * scale;
	context.strokeRect(
		(markArea.left - crop.left) * scale,
		(markArea.top - crop.top) * scale,
		(markArea.right - markArea.left) * scale,
		(markArea.bottom - markArea.top) * scale,
	);
}

function encoded(image: HTMLCanvasElement): Promise<Blob | null> {
	return new Promise((resolve) => image.toBlob(resolve, "image/webp", 0.9));
}
