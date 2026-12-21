import { MAX_MARK_CAPTURE_BYTES } from "./report";

/**
 * Takes the screenshot of a marked element, or gives `null` when it cannot. The panel uses
 * {@link captureMark}. A test passes a fake, as a test browser cannot draw the page.
 */
export type MarkCamera = (element: Element) => Promise<Blob | null>;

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
 * Takes a screenshot of a mark: the marked element with room around it, and an outline on the
 * element, as a WebP image or a PNG image where the browser cannot encode WebP. The browser draws
 * the page again from a copy of its elements, so the screenshot needs no permission and leaves
 * out the controls of feedback mode. It runs in the browser only, and loads its library on the
 * first call.
 *
 * @param element - The marked element.
 * @returns The screenshot, or `null` when the browser cannot draw it or it is larger than
 * `MAX_MARK_CAPTURE_BYTES`.
 */
export const captureMark: MarkCamera = async (element) => {
	try {
		const markArea = element.getBoundingClientRect();
		const wanted = grownArea(markArea, CROP_MARGIN);
		const root = cropRoot(element, wanted);
		const rootArea = root.getBoundingClientRect();
		const crop = clippedArea(wanted, rootArea);
		const scale = cropScale(crop, window.devicePixelRatio);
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
