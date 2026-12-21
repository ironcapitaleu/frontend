import { describe, expect, it } from "vitest";

import { MAX_CAPTURES, MAX_SCREENSHOT_BYTES } from "./report";
import {
	carriesFiles,
	addScreenshots,
	type DraftScreenshot,
	fittedSize,
} from "./screenshots";

const png = (bytes = 10) =>
	new Blob([new Uint8Array(bytes)], { type: "image/png" });

function counter() {
	let next = 0;
	return () => {
		next += 1;
		return `shot-${next}`;
	};
}

describe("addScreenshots", () => {
	it("should add each image with an empty note when the images are valid", () => {
		const first = png();
		const second = png();

		const expectedResult = [
			{ id: "shot-1", image: first, note: "" },
			{ id: "shot-2", image: second, note: "" },
		];

		const result = addScreenshots([], [first, second], counter()).screenshots;

		expect(result).toEqual(expectedResult);
	});

	it("should keep out a file when it is not a PNG, JPEG or WebP image", () => {
		const svg = new Blob(["<svg/>"], { type: "image/svg+xml" });

		const expectedResult = "Add a PNG, JPEG or WebP image.";

		const result = addScreenshots([], [svg], counter()).problem;

		expect(result).toBe(expectedResult);
	});

	it("should keep out an image when it is larger than the limit", () => {
		const expectedResult = 0;

		const result = addScreenshots(
			[],
			[png(MAX_SCREENSHOT_BYTES + 1)],
			counter(),
		).screenshots.length;

		expect(result).toBe(expectedResult);
	});

	it("should ask for a crop when an image is larger than the limit", () => {
		const expectedResult =
			"This screenshot is too large. Crop it and add it again.";

		const result = addScreenshots(
			[],
			[png(MAX_SCREENSHOT_BYTES + 1)],
			counter(),
		).problem;

		expect(result).toBe(expectedResult);
	});

	it("should stop at the limit when the visitor adds more screenshots than a report holds", () => {
		const full: DraftScreenshot[] = Array.from(
			{ length: MAX_CAPTURES - 1 },
			(_, index) => ({ id: `old-${index}`, image: png(), note: "" }),
		);

		const expectedResult = MAX_CAPTURES;

		const result = addScreenshots(full, [png(), png()], counter()).screenshots
			.length;

		expect(result).toBe(expectedResult);
	});

	it("should name the limit when the visitor adds more screenshots than a report holds", () => {
		const full: DraftScreenshot[] = Array.from(
			{ length: MAX_CAPTURES },
			(_, index) => ({ id: `old-${index}`, image: png(), note: "" }),
		);

		const expectedResult = `A report holds ${MAX_CAPTURES} screenshots at most.`;

		const result = addScreenshots(full, [png()], counter()).problem;

		expect(result).toBe(expectedResult);
	});

	it("should name no problem when every image goes in", () => {
		const result = addScreenshots([], [png()], counter()).problem;

		expect(result).toBeNull();
	});
});

describe("fittedSize", () => {
	it("should scale the longer side to the limit when the image is larger", () => {
		const expectedResult = { width: 2560, height: 1600 };

		const result = fittedSize(5120, 3200, 2560);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the size when the image is smaller than the limit", () => {
		const expectedResult = { width: 800, height: 600 };

		const result = fittedSize(800, 600, 2560);

		expect(result).toEqual(expectedResult);
	});
});

describe("carriesFiles", () => {
	it("should return true when the drag holds files", () => {
		const dataTransfer = { types: ["Files"] } as unknown as DataTransfer;

		const expectedResult = true;

		const result = carriesFiles(dataTransfer);

		expect(result).toBe(expectedResult);
	});

	it("should return false when the drag holds only text", () => {
		const dataTransfer = { types: ["text/plain"] } as unknown as DataTransfer;

		const expectedResult = false;

		const result = carriesFiles(dataTransfer);

		expect(result).toBe(expectedResult);
	});
});
