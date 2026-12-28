import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
	makeScreenerRow,
	STORY_SCREENER_ROWS,
} from "@/test/fixtures/screener/screener-rows";
import { startOnAScreen } from "@/test/phoneScreen";
import { render, screen, within } from "@/test/render";

import { FilterSheet } from "./FilterSheet";
import { EMPTY_FILTERS } from "./screener.logic";

describe("FilterSheet", () => {
	it("should close the sheet when the screen grows to 768 px", async () => {
		const user = userEvent.setup();
		const { turnWide } = startOnAScreen("narrow");
		render(
			<FilterSheet
				rows={STORY_SCREENER_ROWS}
				matched={STORY_SCREENER_ROWS}
				filters={EMPTY_FILTERS}
				activeCount={0}
				onRangeChange={vi.fn()}
				onClearAll={vi.fn()}
			/>,
		);

		const expectedResult = "false";

		const button = screen.getByRole("button", { name: "Filters" });
		await user.click(button);
		await screen.findByRole("dialog", { name: "Filters" });
		turnWide();
		const result = button.getAttribute("aria-expanded");

		expect(result).toBe(expectedResult);
	});

	it("should count only companies in US dollars below the bars when the figure is money", async () => {
		const user = userEvent.setup();
		startOnAScreen("narrow");
		const rows = [
			makeScreenerRow({ cik: "0000000001", revenueTtm: 1e9 }),
			makeScreenerRow({ cik: "0000000002", currency: "EUR", revenueTtm: 9e9 }),
		];
		render(
			<FilterSheet
				rows={rows}
				matched={rows}
				filters={EMPTY_FILTERS}
				activeCount={0}
				onRangeChange={vi.fn()}
				onClearAll={vi.fn()}
			/>,
		);

		const expectedResult = "1 of 2 companies report it in US dollars.";

		await user.click(screen.getByRole("button", { name: "Filters" }));
		const figures = await screen.findByRole("list", { name: "Figures" });
		// Revenue is the first figure of the sheet.
		const result = within(figures).getAllByText(/report it/)[0].textContent;

		expect(result).toBe(expectedResult);
	});
});
