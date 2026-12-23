import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { canTravelNow, startTravel } from "./travelRun";

describe("travelRun", () => {
	// jsdom has no `animate`.
	beforeEach(() => {
		Element.prototype.animate = vi.fn();
	});
	afterEach(() => {
		Reflect.deleteProperty(Element.prototype, "animate");
		vi.restoreAllMocks();
		document.body.innerHTML = "";
	});

	it.each([
		["the visitor allows motion at the top of the page", false, 0, true],
		["the visitor asks for reduced motion", true, 0, false],
		["the page is scrolled", false, 40, false],
	])(
		"should report whether a travel can run when %s",
		(_, reduced, scrollY, expectedResult) => {
			vi.spyOn(window, "matchMedia").mockReturnValue({
				matches: reduced,
			} as MediaQueryList);
			vi.spyOn(window, "scrollY", "get").mockReturnValue(scrollY);

			const result = canTravelNow();

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		["a sheet is open", '<div role="dialog" data-open></div>', false],
		["a menu is open", '<div role="menu" data-open></div>', false],
		["a sheet closes", '<div role="dialog" data-closed></div>', true],
	])(
		"should report whether a travel can run when %s",
		(_, popup, expectedResult) => {
			vi.spyOn(window, "matchMedia").mockReturnValue({
				matches: false,
			} as MediaQueryList);
			document.body.innerHTML = popup;

			const result = canTravelNow();

			expect(result).toBe(expectedResult);
		},
	);

	it("should start no travel when a mark has no width", () => {
		// jsdom lays nothing out, so each part has a width of 0.
		document.body.innerHTML = `
			<a data-travel="small-mark"><svg></svg></a>
			<div data-page="/">
				<svg data-travel="mark"></svg>
				<form data-slot="home-search"></form>
			</div>
			<div data-page="/screener">
				<h1 data-travel="title"></h1>
				<form data-slot="home-search"></form>
				<div data-travel="results"></div>
			</div>
			<footer data-travel="footer"></footer>`;

		const expectedResult = null;

		const result = startTravel({
			to: "/screener",
			previous: null,
			onEnd: () => {},
		});

		expect(result).toBe(expectedResult);
	});
});
