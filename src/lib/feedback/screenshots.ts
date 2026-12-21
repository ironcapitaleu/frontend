import { MAX_CAPTURES, MAX_SCREENSHOT_BYTES, SCREENSHOT_TYPES } from "./report";

/** One screenshot of a draft, with the note the visitor wrote for it. */
export interface DraftScreenshot {
	readonly id: string;
	readonly image: Blob;
	readonly note: string;
}

/** The screenshots of a draft after an addition, and why a file stayed out. */
export interface AddedScreenshots {
	readonly screenshots: readonly DraftScreenshot[];
	/** The problem of the last file that stayed out, or `null` when every file went in. */
	readonly problem: string | null;
}

/** The longest side of a screenshot that the panel shrinks. */
export const SHRUNK_LONG_SIDE = 2560;

/**
 * Adds images to the screenshots of a draft, up to `MAX_CAPTURES`. A file that is not a PNG,
 * JPEG or WebP image, or is larger than `MAX_SCREENSHOT_BYTES`, stays out.
 *
 * @param current - The screenshots of the draft.
 * @param images - The images to add, in their order.
 * @param newId - Makes the ID of a new screenshot.
 */
export function addScreenshots(
	current: readonly DraftScreenshot[],
	images: readonly Blob[],
	newId: () => string,
): AddedScreenshots {
	let problem: string | null = null;
	const screenshots = [...current];
	for (const image of images) {
		if (!SCREENSHOT_TYPES.includes(image.type)) {
			problem = "Add a PNG, JPEG or WebP image.";
		} else if (image.size > MAX_SCREENSHOT_BYTES) {
			problem = "This screenshot is too large. Crop it and add it again.";
		} else if (screenshots.length >= MAX_CAPTURES) {
			problem = `A report holds ${MAX_CAPTURES} screenshots at most.`;
		} else {
			screenshots.push({ id: newId(), image, note: "" });
		}
	}
	return { screenshots, problem };
}

/**
 * The size of an image scaled down so that its longer side is at most `longSide`. A smaller image
 * keeps its size.
 *
 * @param width - The width of the image in pixels.
 * @param height - The height of the image in pixels.
 * @param longSide - The most pixels of the longer side.
 */
export function fittedSize(
	width: number,
	height: number,
	longSide: number,
): { readonly width: number; readonly height: number } {
	const scale = Math.min(1, longSide / Math.max(width, height));
	return {
		width: Math.round(width * scale),
		height: Math.round(height * scale),
	};
}

/**
 * Makes a screenshot fit `MAX_SCREENSHOT_BYTES`, as a screenshot of a high-density screen often is
 * several megabytes. A screenshot that fits stays as it is. A larger one is scaled to
 * {@link SHRUNK_LONG_SIDE} and saved as a WebP image, or as a JPEG image where the browser cannot
 * encode WebP. The browser does the work, so this runs in the browser only.
 *
 * @param image - The screenshot as the visitor pasted, dropped or chose it.
 * @returns The screenshot that fits, or the image as it was when the browser cannot read it.
 */
export async function shrinkScreenshot(image: Blob): Promise<Blob> {
	if (
		image.size <= MAX_SCREENSHOT_BYTES ||
		!SCREENSHOT_TYPES.includes(image.type)
	) {
		return image;
	}
	try {
		const bitmap = await createImageBitmap(image);
		const size = fittedSize(bitmap.width, bitmap.height, SHRUNK_LONG_SIDE);
		const canvas = document.createElement("canvas");
		canvas.width = size.width;
		canvas.height = size.height;
		const context = canvas.getContext("2d");
		if (context !== null) {
			// JPEG has no transparency, so the shadow of a window capture turns white, not black.
			context.fillStyle = "#fff";
			context.fillRect(0, 0, size.width, size.height);
			context.drawImage(bitmap, 0, 0, size.width, size.height);
		}
		bitmap.close();
		// Safari is expected to return a PNG for a WebP request, so a result that is not WebP becomes a JPEG.
		const webp = await canvasBlob(canvas, "image/webp");
		const shrunk =
			webp?.type === "image/webp"
				? webp
				: await canvasBlob(canvas, "image/jpeg");
		return shrunk ?? image;
	} catch {
		// The browser could not read the image. `addScreenshots` names the problem.
		return image;
	}
}

function canvasBlob(
	canvas: HTMLCanvasElement,
	type: string,
): Promise<Blob | null> {
	return new Promise((resolve) => canvas.toBlob(resolve, type, 0.85));
}

/**
 * Whether a drag holds files, as opposed to text or a link.
 *
 * @param dataTransfer - The data of the drag.
 * @returns `true` when the drag carries at least one file.
 */
export function carriesFiles(dataTransfer: DataTransfer): boolean {
	return [...dataTransfer.types].includes("Files");
}
