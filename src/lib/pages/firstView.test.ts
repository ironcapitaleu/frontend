import { describe, expect, it } from "vitest";

import { firstViewModules } from "../../test/firstView";

/** The code that loads at the first use of the page, or later. */
const LATER_MODULES = [
	"sonner",
	"src/components/AlphaNote.tsx",
	"src/components/auth/AccountPopup.tsx",
	"src/components/company/ValueFactsSheet.tsx",
	"src/components/feedback/FeedbackPanel.tsx",
	"src/components/ui/sonner/sonner.tsx",
	"src/components/ui/theme-toggle/theme-menu.tsx",
	"src/components/ui/tooltip/tooltip.tsx",
	"src/pages/company/tabs/CapitalStructurePanel.tsx",
	"src/pages/company/tabs/FilingsPanel.tsx",
	"src/pages/company/tabs/FinancialsPanel.tsx",
	"src/pages/company/tabs/SegmentsPanel.tsx",
	"src/pages/company/tabs/ShareholderReturnsPanel.tsx",
];

describe("the first view of a page", () => {
	// A direct import puts the code back into the first view, and the build says nothing.
	it("should load no code that loads later when a page starts", () => {
		const modules = firstViewModules();

		const expectedResult: string[] = [];

		const result = LATER_MODULES.filter((module) => modules.has(module));

		expect(result).toEqual(expectedResult);
	});

	it("should find the Feedback button when a page starts", () => {
		const expectedResult = true;

		const result = firstViewModules().has(
			"src/components/feedback/FeedbackLauncher.tsx",
		);

		expect(result).toBe(expectedResult);
	});
});
