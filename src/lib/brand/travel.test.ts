import { describe, expect, it } from "vitest";

import {
	isTravel,
	type TravelPlaces,
	travelDuration,
	travelPose,
	travelPoses,
} from "./travel";

const PLACES: TravelPlaces = {
	mark: {
		home: { left: 588, top: 200, width: 104 },
		header: { left: 100, top: 20, width: 26 },
	},
	search: {
		home: { left: 352, top: 400, width: 576 },
		page: { left: 800, top: 120, width: 400 },
	},
	footerDrop: null,
};

/** A short page without the search, whose footer rests 12 px lower than on the home page. */
const PLACES_WITHOUT_SEARCH: TravelPlaces = {
	...PLACES,
	search: { home: PLACES.search.home, page: null },
	footerDrop: 12,
};

describe("isTravel", () => {
	it.each([
		["/", "/screener", true],
		["/screener", "/", true],
		["/", "/", false],
		["/", "/about", true],
		["/companies/AAPL", "/", true],
		["/about", "/screener", false],
		["/search", "/", false],
		["/search/", "/", false],
		["/Search", "/", false],
		["/searches", "/", true],
	])(
		"should answer for the change when the path goes from %s to %s",
		(from, to, expectedResult) => {
			const result = isTravel(from, to);

			expect(result).toBe(expectedResult);
		},
	);
});

describe("travelDuration", () => {
	it.each([
		["the full time", 0, 1, false, 1150],
		["the full time of a phone", 1, 0, true, 1000],
		["the share of the way", 0.8, 0, false, 920],
		["the shortest time", 0.1, 0, false, 517.5],
	])(
		"should return %s when the travel goes from %d to %d",
		(_, from, to, isPhone, expectedResult) => {
			const result = travelDuration(from, to, isPhone);

			expect(result).toBeCloseTo(expectedResult);
		},
	);
});

describe("travelPose", () => {
	it("should leave each part of the home page in its place when the progress is 0", () => {
		const expectedResult = {
			mark: {
				transform: "translate3d(0.00px, 0.00px, 0) scale(1.0000)",
				transformOrigin: "0 0",
			},
			words: { transform: "translate3d(0.00px, 0.00px, 0)", opacity: 1 },
			search: {
				transform: "translate3d(0.00px, 0.00px, 0)",
				width: "576.00px",
				opacity: 1,
			},
			title: { transform: "translate3d(0.00px, 14.00px, 0)", opacity: 0 },
			content: { transform: "translate3d(0.00px, 36.00px, 0)", opacity: 0 },
			footer: { transform: "translate3d(0.00px, 0.00px, 0)", opacity: 1 },
		};

		const result = travelPose(0, PLACES);

		expect(result).toEqual(expectedResult);
	});

	it("should put the mark and the search on their places of the screener when the progress is 1", () => {
		const expectedResult = {
			mark: {
				transform: "translate3d(-488.00px, -180.00px, 0) scale(0.2500)",
				transformOrigin: "0 0",
			},
			words: { transform: "translate3d(0.00px, -280.00px, 0)", opacity: 0 },
			search: {
				transform: "translate3d(360.00px, -280.00px, 0)",
				width: "400.00px",
				opacity: 1,
			},
			title: { transform: "translate3d(0.00px, 0.00px, 0)", opacity: 1 },
			content: { transform: "translate3d(0.00px, 0.00px, 0)", opacity: 1 },
			footer: { transform: "translate3d(0.00px, 0.00px, 0)", opacity: 0 },
		};

		const result = travelPose(1, PLACES);

		expect(result).toEqual(expectedResult);
	});

	it("should take the search along with the mark and fade it when the page has no search", () => {
		const expectedResult = {
			search: {
				transform: "translate3d(0.00px, -180.00px, 0)",
				width: "576.00px",
				opacity: 0,
			},
			footer: { transform: "translate3d(0.00px, 12.00px, 0)", opacity: 1 },
		};

		const { search, footer } = travelPose(1, PLACES_WITHOUT_SEARCH);
		const result = { search, footer };

		expect(result).toEqual(expectedResult);
	});

	it("should move the mark along a curve when the travel is halfway", () => {
		const expectedResult = "translate3d(-160.98px, -120.62px, 0) scale(0.5000)";

		const result = travelPose(0.5, PLACES).mark.transform;

		expect(result).toBe(expectedResult);
	});

	it("should hide the words before the title shows when the travel is halfway", () => {
		const expectedResult = { words: 0, title: 0 };

		const pose = travelPose(0.5, PLACES);
		const result = { words: pose.words.opacity, title: pose.title.opacity };

		expect(result).toEqual(expectedResult);
	});
});

describe("travelPoses", () => {
	it("should start and end at the given progress when the travel turns on its way", () => {
		const expectedResult = [travelPose(0.4, PLACES), travelPose(0, PLACES)];

		const poses = travelPoses(0.4, 0, PLACES);
		const result = [poses[0], poses[poses.length - 1]];

		expect(result).toEqual(expectedResult);
	});

	it("should return the ends and 27 poses between them when the travel starts", () => {
		const expectedResult = 29;

		const result = travelPoses(0, 1, PLACES).length;

		expect(result).toBe(expectedResult);
	});
});
