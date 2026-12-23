import { describe, expect, it } from "vitest";

import {
	COMPOSER_WIDTH,
	type ComposerRoom,
	composerPlace,
	GAP,
} from "./composerPlace";

const room: ComposerRoom = {
	screen: { width: 1280, height: 800 },
	composerHeight: 180,
	barRoom: 76,
	isDocked: false,
};

/** An area of 100 by `height` px whose top edge sits at `top`. */
const markAt = (top: number, height: number) => ({
	left: 100,
	top,
	right: 200,
	bottom: top + height,
});

describe("composerPlace", () => {
	it("should open the composer under the mark when the mark sits high on the screen", () => {
		const expectedResult = { left: GAP, width: COMPOSER_WIDTH, top: 126 };

		const result = composerPlace(markAt(100, 20), room);

		expect(result).toEqual(expectedResult);
	});

	it("should open the composer above the mark when the mark sits low on the screen", () => {
		const expectedResult = { left: GAP, width: COMPOSER_WIDTH, bottom: 206 };

		const result = composerPlace(markAt(600, 20), room);

		expect(result).toEqual(expectedResult);
	});

	it("should open the composer under a low mark when no room is left above it", () => {
		const expectedResult = { left: GAP, width: COMPOSER_WIDTH, top: 506 };

		const result = composerPlace(markAt(100, 400), room);

		expect(result).toEqual(expectedResult);
	});

	it("should open the composer on the right of the mark when a tall mark leaves room there", () => {
		const expectedResult = { left: 632, width: COMPOSER_WIDTH, top: 150 };

		const result = composerPlace(
			{ left: 20, top: 150, right: 620, bottom: 700 },
			room,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should open the composer on the left of the mark when a tall mark leaves room only there", () => {
		const expectedResult = { left: 258, width: COMPOSER_WIDTH, top: 150 };

		const result = composerPlace(
			{ left: 660, top: 150, right: 1260, bottom: 700 },
			room,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the composer above the bar when it sits beside a mark that starts low", () => {
		const expectedResult = { left: 632, width: COMPOSER_WIDTH, top: 324 };

		const result = composerPlace(
			{ left: 20, top: 400, right: 620, bottom: 900 },
			{ ...room, composerHeight: 400 },
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the composer on the screen when it sits beside a mark that starts above it", () => {
		const expectedResult = { left: 632, width: COMPOSER_WIDTH, top: GAP };

		const result = composerPlace(
			{ left: 20, top: -800, right: 620, bottom: 1600 },
			room,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the composer on the screen when a tall mark is scrolled out on the left", () => {
		const expectedResult = { left: GAP, width: COMPOSER_WIDTH, top: 150 };

		const result = composerPlace(
			{ left: -500, top: 150, right: -100, bottom: 700 },
			room,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the composer on the screen when a tall mark is scrolled out on the right", () => {
		const expectedResult = { left: 878, width: COMPOSER_WIDTH, top: 150 };

		const result = composerPlace(
			{ left: 1400, top: 150, right: 1700, bottom: 700 },
			room,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should place the composer above the bar when the gap at the top makes both ends equal", () => {
		const expectedResult = { left: 870, width: COMPOSER_WIDTH, bottom: 76 };

		const result = composerPlace(
			{ left: 20, top: 32, right: 1260, bottom: 704 },
			room,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should place the composer above the bar when the mark fills the screen", () => {
		const expectedResult = { left: 870, width: COMPOSER_WIDTH, bottom: 76 };

		const result = composerPlace(
			{ left: 20, top: -800, right: 1260, bottom: 1600 },
			room,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should place the composer at the top of the screen when a wide mark leaves more room there", () => {
		const expectedResult = { left: 870, width: COMPOSER_WIDTH, top: GAP };

		const result = composerPlace(
			{ left: 20, top: 180, right: 1260, bottom: 780 },
			room,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should dock the composer above the measured bar when the screen is narrow", () => {
		const expectedResult = { left: GAP, right: GAP, bottom: 120 };

		const result = composerPlace(markAt(100, 20), {
			...room,
			barRoom: 120,
			isDocked: true,
		});

		expect(result).toEqual(expectedResult);
	});

	it("should keep the composer inside the right edge when the mark ends near it", () => {
		const expectedResult = {
			left: room.screen.width - COMPOSER_WIDTH - GAP,
			width: COMPOSER_WIDTH,
			top: 126,
		};

		const result = composerPlace(
			{
				left: 1170,
				top: 100,
				right: 1270,
				bottom: 120,
			},
			room,
		);

		expect(result).toEqual(expectedResult);
	});
});
