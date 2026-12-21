import type { Area, MarkCamera } from "../../../lib/feedback/markCapture";

/** The image that {@link alwaysShootingCamera} gives: a small WebP blob with no picture in it. */
export const FAKE_MARK_IMAGE = new Blob(["mark"], { type: "image/webp" });

/** A camera fake that gives {@link FAKE_MARK_IMAGE} for every mark. */
export const alwaysShootingCamera: MarkCamera = async () => FAKE_MARK_IMAGE;

/** A camera fake that gives no screenshot, as on a page the browser cannot draw. */
export const alwaysFailingCamera: MarkCamera = async () => null;

/** A camera fake that holds each screenshot until the test releases it. */
export interface HeldCamera {
	readonly camera: MarkCamera;
	/** Gives the held screenshots, as when the browser finishes drawing. */
	readonly release: (image: Blob | null) => void;
}

/** A camera fake whose screenshots stay on the way until the test calls `release`. */
export function alwaysHoldingCamera(): HeldCamera {
	const waiting: ((image: Blob | null) => void)[] = [];
	return {
		camera: () =>
			new Promise((resolve) => {
				waiting.push(resolve);
			}),
		release: (image) => {
			for (const resolve of waiting.splice(0)) {
				resolve(image);
			}
		},
	};
}

/** A camera fake that keeps each area it was asked to draw. */
export interface RecordingCamera {
	readonly camera: MarkCamera;
	/** The areas, oldest first. */
	readonly areas: readonly Area[];
	/** Forgets the areas, so a test sees only its own. */
	readonly clear: () => void;
}

/** A camera fake that gives {@link FAKE_MARK_IMAGE} and keeps the area of each screenshot. */
export function alwaysRecordingCamera(): RecordingCamera {
	const areas: Area[] = [];
	return {
		areas,
		clear: () => {
			areas.length = 0;
		},
		camera: async (_element, area) => {
			if (area !== undefined) {
				areas.push(area);
			}
			return FAKE_MARK_IMAGE;
		},
	};
}
