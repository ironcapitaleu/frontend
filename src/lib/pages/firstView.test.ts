import { describe, expect, it } from "vitest";

import { firstViewModules } from "../../test/firstView";

/** The code that loads at the first use of the page, or later. */
const LATER_MODULES = [
	"src/components/AlphaNote.tsx",
	"src/components/auth/AccountPopup.tsx",
	"src/components/ui/theme-toggle/theme-menu.tsx",
];

describe("the first view of a page", () => {
	// A direct import puts the code back into the first view, and the build says nothing.
	it("should load no code of a popup when a page starts", () => {
		const modules = firstViewModules();

		const expectedResult: string[] = [];

		const result = LATER_MODULES.filter((module) => modules.has(module));

		expect(result).toEqual(expectedResult);
	});

	it("should find the button of a popup when a page starts", () => {
		const expectedResult = true;

		const result = firstViewModules().has("src/components/AlphaTrigger.tsx");

		expect(result).toBe(expectedResult);
	});
});
