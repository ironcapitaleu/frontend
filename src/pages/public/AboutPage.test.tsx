import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it } from "vitest";

import App from "../../App";
import { loadEveryPage } from "../../lib/pages/pageOnDemand";
import { render, screen } from "../../test/render";
import AboutPage from "./AboutPage";

// The app loads the code of a page when it opens. The tests read the page at once.
beforeAll(loadEveryPage);

describe("AboutPage", () => {
	it("should show the opening statement as the title when the page is opened", () => {
		render(<AboutPage />);

		const expectedResult =
			"Every successful investment begins with a deep understanding of the business.";

		const result = screen.getByRole("heading", { level: 1 }).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should link the filing of the example figure when the page is opened", () => {
		render(<AboutPage />);

		const expectedResult =
			"https://www.sec.gov/Archives/edgar/data/320193/000032019326000026/0000320193-26-000026-index.htm";

		const result = screen
			.getByRole("link", { name: "Open the filing on SEC EDGAR" })
			.getAttribute("href");

		expect(result).toBe(expectedResult);
	});

	it("should link each tool when the page is opened", () => {
		render(<AboutPage />);

		const expectedResult = ["/", "/screener", "/side-by-side"];

		const result = ["Company pages", "Screener", "Side by Side"].map((name) =>
			screen.getByRole("link", { name }).getAttribute("href"),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should open the feedback panel when the visitor reports a wrong figure", async () => {
		const user = userEvent.setup();
		render(<App />, { initialEntries: ["/about"] });

		const expectedResult = "Your feedback summary";

		await user.click(
			screen.getByRole("button", { name: /found a wrong figure/i }),
		);
		const result = await screen.findByRole("dialog");

		expect(result).toHaveAccessibleName(expectedResult);
	});
});
