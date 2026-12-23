import { act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PHONE_QUERY } from "@/hooks/usePhone";
import { STORY_SCREENER_ROWS } from "@/test/fixtures/screener/screener-rows";
import { render, screen } from "@/test/render";

import { FilterSheet } from "./FilterSheet";
import { EMPTY_FILTERS } from "./screener.logic";

const stubMatchMedia = window.matchMedia;

/** Makes the screen a phone, and returns a function that turns it to a wide screen. */
function startOnAPhone(): () => void {
	const listeners = new Set<(event: Event) => void>();
	let phone = true;
	window.matchMedia = (query: string) =>
		({
			...stubMatchMedia(query),
			matches: phone && query === PHONE_QUERY,
			addEventListener: (_type: string, listener: (event: Event) => void) =>
				listeners.add(listener),
			removeEventListener: (_type: string, listener: (event: Event) => void) =>
				listeners.delete(listener),
		}) as unknown as MediaQueryList;
	return () => {
		phone = false;
		for (const listener of listeners) listener(new Event("change"));
	};
}

describe("FilterSheet", () => {
	afterEach(() => {
		window.matchMedia = stubMatchMedia;
	});

	it("should close the sheet when the screen grows to 768 px", async () => {
		const user = userEvent.setup();
		const turnWide = startOnAPhone();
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
		act(turnWide);
		const result = button.getAttribute("aria-expanded");

		expect(result).toBe(expectedResult);
	});
});
