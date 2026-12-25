import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import type {
	SavedItemsGateway,
	SavedScreen,
} from "../../lib/savedItems/gateway";
import type { ScreenerSource } from "../../lib/screener/source";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { fakeSavedScreen } from "../../test/fixtures/savedItems/screens";
import { GOLD_SCREENER_ROWS } from "../../test/fixtures/screener/screener-rows";
import { render, screen, waitFor } from "../../test/render";
import { Toaster } from "../ui/sonner";
import { SavedScreens } from "./SavedScreens";

const screenerSource: ScreenerSource = {
	load: async () => ({ asOf: "2026-10-30", rows: GOLD_SCREENER_ROWS }),
};

const renderSection = (
	saved: SavedScreen,
	change: Partial<SavedItemsGateway> = {},
) => {
	const gateway = { ...inMemorySavedItems([], [saved]), ...change };
	render(
		<>
			<SavedScreens gateway={gateway} />
			<Toaster />
		</>,
		{ screenerSource },
	);
};

const press = async (name: string) =>
	userEvent.click(await screen.findByRole("button", { name }));

/** Fails the first call, and then does nothing. */
const failingOnce = () => {
	let calls = 0;
	return async () => {
		calls += 1;
		if (calls === 1) throw new Error("offline");
	};
};

describe("SavedScreens", () => {
	it("should load again and keep the focus in the section when the user presses Try again", async () => {
		const load = failingOnce();
		renderSection(fakeSavedScreen, {
			listScreens: async () => {
				await load();
				return [fakeSavedScreen];
			},
		});

		const expectedResult = screen.getByRole("region", {
			name: "Saved screens",
		});

		await press("Try again");
		await screen.findByRole("link");
		const result = document.activeElement;

		expect(result).toBe(expectedResult);
	});

	it("should offer no Undo when the settings of the deleted screen are unreadable", async () => {
		renderSection({ ...fakeSavedScreen, name: "Lost", settings: null });

		const expectedResult = null;

		await press("Delete Lost");
		await screen.findByText("“Lost” is deleted.");
		const result = screen.queryByRole("button", { name: "Undo" });

		expect(result).toBe(expectedResult);
	});

	it("should close the toast of a failed deletion when the user starts to rename the screen", async () => {
		renderSection(
			{ ...fakeSavedScreen, name: "Before" },
			{ removeScreen: failingOnce() },
		);
		await press("Delete Before");
		await screen.findByText("“Before” was not deleted.");

		const expectedResult = null;

		await press("Rename Before");
		await waitFor(() => {
			if (screen.queryByText("“Before” was not deleted.")) {
				throw new Error("still open");
			}
		});
		const result = screen.queryByText("Try again");

		expect(result).toBe(expectedResult);
	});
});
