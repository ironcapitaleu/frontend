import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { useScreenerSnapshot } from "../../hooks/useScreenerSnapshot";
import type { SavedItemsGateway } from "../../lib/savedItems/gateway";
import type { ScreenerSource } from "../../lib/screener/source";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { fakeSavedScreen } from "../../test/fixtures/savedItems/screens";
import { alwaysFailingScreenerSource } from "../../test/fixtures/screener/always-failing";
import { alwaysLoadedScreenerSource } from "../../test/fixtures/screener/always-loaded";
import { render, screen, waitFor } from "../../test/render";
import { Toaster } from "../ui/sonner";
import { SavedScreens } from "./SavedScreens";

/** The section with a load of its own. */
function Section({ gateway }: { gateway: SavedItemsGateway }) {
	return <SavedScreens gateway={gateway} figures={useScreenerSnapshot()} />;
}

const renderSection = (
	saved: typeof fakeSavedScreen,
	change: Partial<SavedItemsGateway> = {},
	screenerSource: ScreenerSource = alwaysLoadedScreenerSource(),
) => {
	const gateway = { ...inMemorySavedItems([], [saved]), ...change };
	render(
		<>
			<Section gateway={gateway} />
			<Toaster />
		</>,
		{ screenerSource },
	);
};

const press = async (name: string) =>
	userEvent.click(await screen.findByRole("button", { name }));

/** Fails the first call, and then answers with `value`. */
const failingOnce = <Value,>(value: Value) =>
	vi.fn(async () => value).mockRejectedValueOnce(new Error("offline"));

const failingList = () => ({ listScreens: failingOnce([fakeSavedScreen]) });

describe("SavedScreens", () => {
	it("should keep the focus in the section when the user presses Try again", async () => {
		renderSection(fakeSavedScreen, failingList());

		const expectedResult = screen.getByRole("region", {
			name: "Saved screens",
		});

		await press("Try again");
		await screen.findByRole("link", { name: fakeSavedScreen.name });
		const result = document.activeElement;

		expect(result).toBe(expectedResult);
	});

	it("should count the companies when both loads failed and the user presses Try again", async () => {
		const snapshot = await alwaysLoadedScreenerSource().load();
		renderSection(fakeSavedScreen, failingList(), {
			load: failingOnce(snapshot),
		});

		const expectedResult = "5 companies";

		await press("Try again");
		const result = (await screen.findByText("companies")).parentElement;

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should keep the screens and show no number when only the screener data fails", async () => {
		renderSection(fakeSavedScreen, {}, alwaysFailingScreenerSource());

		const expectedResult = null;

		await screen.findByRole("link", { name: fakeSavedScreen.name });
		const result = screen.queryByText("companies");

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
			{ removeScreen: failingOnce(undefined) },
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
