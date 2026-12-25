import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import type { ScreenerSource } from "../../lib/screener/source";
import { fakeSavedCompanies } from "../../test/fixtures/savedItems/companies";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { fakeSavedScreen } from "../../test/fixtures/savedItems/screens";
import { alwaysFailingScreenerSource } from "../../test/fixtures/screener/always-failing";
import { alwaysLoadedScreenerSource } from "../../test/fixtures/screener/always-loaded";
import { render, screen } from "../../test/render";
import { SavedItems } from "./SavedItems";

describe("SavedItems", () => {
	it("should count the companies of a screen when Try again loads the figures of the companies", async () => {
		let source = alwaysFailingScreenerSource();
		const screenerSource: ScreenerSource = { load: () => source.load() };
		const gateway = inMemorySavedItems(fakeSavedCompanies, [fakeSavedScreen]);
		render(<SavedItems gateway={gateway} />, { screenerSource });
		const tryAgain = await screen.findByRole("button", { name: "Try again" });
		source = alwaysLoadedScreenerSource();

		const expectedResult = "5 companies";

		await userEvent.click(tryAgain);
		const result = (await screen.findByText("companies")).parentElement;

		expect(result).toHaveTextContent(expectedResult);
	});
});
