import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { STORY_SCREENER_ROWS } from "@/test/fixtures/screener/screener-rows";
import { startOnAScreen } from "@/test/phoneScreen";
import { render, screen } from "@/test/render";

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
});
