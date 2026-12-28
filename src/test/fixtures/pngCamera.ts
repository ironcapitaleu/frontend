import type { PngCamera } from "../../lib/drawPng";

/** A camera fake for a browser that cannot make the image. */
export const alwaysFailingPngCamera: PngCamera = async () => {
	throw new Error("The browser cannot make the image");
};

/** A camera fake that never finishes. Use it to arrange the state of a save on its way. */
export const alwaysPendingPngCamera: PngCamera = () => new Promise(() => {});
