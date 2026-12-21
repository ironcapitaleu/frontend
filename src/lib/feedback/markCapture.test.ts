import { afterEach, describe, expect, it, vi } from "vitest";

import {
	CROP_LONG_SIDE,
	clippedArea,
	cropRoot,
	cropScale,
	drawScale,
	grownArea,
	imageWithin,
	MAX_DRAWN_PIXELS,
} from "./markCapture";

function placed(element: Element, area: DOMRectInit): void {
	element.getBoundingClientRect = () => DOMRect.fromRect(area);
}

afterEach(() => {
	document.body.innerHTML = "";
	vi.useRealTimers();
});

describe("grownArea", () => {
	it("should add the margin on each side when the area grows", () => {
		const expectedResult = { left: 90, top: 10, right: 230, bottom: 70 };

		const result = grownArea(
			{ left: 100, top: 30, right: 220, bottom: 50 },
			{ x: 10, y: 20 },
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("clippedArea", () => {
	it("should keep the part inside the bound when the area runs past it", () => {
		const expectedResult = { left: 0, top: 20, right: 300, bottom: 80 };

		const result = clippedArea(
			{ left: -50, top: 20, right: 350, bottom: 80 },
			{ left: 0, top: 0, right: 300, bottom: 400 },
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("cropScale", () => {
	it("should draw at the pixel density of the screen when the crop is small", () => {
		const expectedResult = 2;

		const result = cropScale({ left: 0, top: 0, right: 400, bottom: 200 }, 2);

		expect(result).toBe(expectedResult);
	});

	it("should draw at most at 2 when the screen is denser", () => {
		const expectedResult = 2;

		const result = cropScale({ left: 0, top: 0, right: 400, bottom: 200 }, 3);

		expect(result).toBe(expectedResult);
	});

	it("should keep the longer side within the limit when the crop is wide", () => {
		const expectedResult = CROP_LONG_SIDE / 1600;

		const result = cropScale({ left: 0, top: 0, right: 1600, bottom: 300 }, 2);

		expect(result).toBe(expectedResult);
	});
});

describe("cropRoot", () => {
	it("should pick the nearest ancestor that holds the whole area", () => {
		document.body.innerHTML =
			"<section><table><tbody><tr><td>221.0</td></tr></tbody></table></section>";
		const cell = document.querySelector("td") as Element;
		placed(document.querySelector("tr") as Element, {
			x: 0,
			y: 100,
			width: 800,
			height: 40,
		});
		placed(document.querySelector("tbody") as Element, {
			x: 0,
			y: 0,
			width: 800,
			height: 300,
		});
		placed(document.querySelector("table") as Element, {
			x: 0,
			y: 0,
			width: 800,
			height: 300,
		});

		const expectedResult = document.querySelector("tbody");

		const result = cropRoot(cell, {
			left: 100,
			top: 20,
			right: 500,
			bottom: 200,
		});

		expect(result).toBe(expectedResult);
	});

	it("should pick body when no ancestor holds the whole area", () => {
		document.body.innerHTML = "<p><b>221.0</b></p>";
		placed(document.querySelector("p") as Element, {
			x: 0,
			y: 0,
			width: 100,
			height: 20,
		});

		const expectedResult = document.body;

		const result = cropRoot(document.querySelector("b") as Element, {
			left: -10,
			top: 0,
			right: 50,
			bottom: 10,
		});

		expect(result).toBe(expectedResult);
	});
});

describe("drawScale", () => {
	it("should draw at the scale of the crop when the root is small", () => {
		const crop = { left: 0, top: 0, right: 400, bottom: 200 };
		const expectedResult = 2;

		const result = drawScale(crop, crop, 2);

		expect(result).toBe(expectedResult);
	});

	it("should keep the drawn pixels at the limit when the root is a long page", () => {
		const crop = { left: 0, top: 0, right: 375, bottom: 300 };
		const page = { left: 0, top: -4000, right: 375, bottom: 5000 };
		const expectedResult = MAX_DRAWN_PIXELS;

		const scale = drawScale(crop, page, 2);
		const result = Math.round(375 * scale * 9000 * scale);

		expect(result).toBe(expectedResult);
	});
});

describe("imageWithin", () => {
	it("should give the screenshot when it arrives in time", async () => {
		const image = new Blob(["mark"]);
		const expectedResult = image;

		const result = await imageWithin(Promise.resolve(image), 1000);

		expect(result).toBe(expectedResult);
	});

	it("should give null when the camera fails", async () => {
		const expectedResult = null;

		const result = await imageWithin(Promise.reject(new Error("blank")), 1000);

		expect(result).toBe(expectedResult);
	});

	it("should give null when the screenshot takes longer than the limit", async () => {
		vi.useFakeTimers();
		const never = new Promise<Blob | null>(() => {});
		const expectedResult = null;

		const waiting = imageWithin(never, 1000);
		await vi.advanceTimersByTimeAsync(1000);
		const result = await waiting;

		expect(result).toBe(expectedResult);
	});
});
