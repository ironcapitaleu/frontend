import { afterEach, describe, expect, it } from "vitest";

import {
	CROP_LONG_SIDE,
	clippedArea,
	cropRoot,
	cropScale,
	grownArea,
} from "./markCapture";

function placed(element: Element, area: DOMRectInit): void {
	element.getBoundingClientRect = () => DOMRect.fromRect(area);
}

afterEach(() => {
	document.body.innerHTML = "";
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
