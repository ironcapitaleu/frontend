import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";

import { Toaster } from "@/components/ui/sonner";
import { ScreenerSourceProvider } from "@/contexts/ScreenerSourceContext";
import { useScreenerSnapshot } from "@/hooks/useScreenerSnapshot";
import type { SavedItemsGateway, SavedScreen } from "@/lib/savedItems/gateway";
import { alwaysFailingSavedItems } from "../../test/fixtures/savedItems/always-failing";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { fakeSavedScreens } from "../../test/fixtures/savedItems/screens";
import { alwaysLoadedScreenerSource } from "../../test/fixtures/screener/always-loaded";
import { SavedScreens } from "./SavedScreens";

const source = alwaysLoadedScreenerSource();
const holding = (...screens: SavedScreen[]) => inMemorySavedItems([], screens);

/** Toasts outlive a story, so each story that shows one names its screen. */
const named = (name: string): SavedScreen => ({ ...fakeSavedScreens[0], name });

/** The section with a load of its own. */
function Section({ gateway }: { gateway: SavedItemsGateway }) {
	return <SavedScreens gateway={gateway} figures={useScreenerSnapshot()} />;
}

/** Creates the gateway on each mount. A story that changes it can then run again. */
const withNew = (create: () => SavedItemsGateway) => ({
	render: function WithNewGateway() {
		const [gateway] = useState(create);
		return <Section gateway={gateway} />;
	},
});

/** The saved screens of an account. The screens are sample data. */
const meta: Meta<typeof SavedScreens> = {
	title: "Components/Account/SavedScreens",
	component: SavedScreens,
	tags: ["autodocs"],
	render: ({ gateway }) => <Section gateway={gateway} />,
	decorators: [
		(Story) => (
			<MemoryRouter>
				<ScreenerSourceProvider source={source}>
					<div className="max-w-6xl">
						<Story />
						<Toaster />
					</div>
				</ScreenerSourceProvider>
			</MemoryRouter>
		),
	],
};

export default meta;
type Story = StoryObj<typeof SavedScreens>;

const press = async (name: string) =>
	userEvent.click(await screen.findByRole("button", { name }));

const enterName = async (name: string) => {
	const field = await screen.findByRole("textbox");
	await userEvent.clear(field);
	await userEvent.type(field, `${name}{Enter}`);
};

/** Three screens, the newest save first, with the number of companies in each. */
export const Default: Story = {
	...withNew(() => holding(...fakeSavedScreens)),
	play: async ({ canvasElement }) => {
		const expectedResult = ["5 companies", "1 company", "6 companies"];

		const units = await within(canvasElement).findAllByText(/^compan(y|ies)$/);
		const result = units.map((unit) => unit.parentElement?.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** An account with no saved screen. */
export const Empty: Story = {
	args: { gateway: holding() },
	play: async ({ canvasElement }) => {
		const expectedResult = "/screener";

		const result = await within(canvasElement).findByRole("link");

		await expect(result).toHaveAttribute("href", expectedResult);
	},
};

/** During the load, rows hold the place of the screens. */
export const Loading: Story = {
	args: { gateway: { ...holding(), listScreens: () => new Promise(() => {}) } },
	play: async ({ canvasElement }) => {
		const result = within(canvasElement).getByRole("status");

		await expect(result).toHaveAccessibleName("Loading the saved screens");
	},
};

/** The screens did not load. */
export const Failed: Story = {
	args: { gateway: alwaysFailingSavedItems() },
	play: async ({ canvasElement }) => {
		const expectedResult = "Your saved screens did not load.";

		const result = await within(canvasElement).findByRole("alert");

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** "Delete" takes the screen off the list, and "Undo" in the toast brings it back. */
export const Restored: Story = {
	...withNew(() => holding(named("Cheap retailers"))),
	play: async ({ canvasElement }) => {
		const expectedResult = "Cheap retailers";

		await press("Delete Cheap retailers");
		await screen.findByText("“Cheap retailers” is deleted.");
		await press("Undo");
		const result = await within(canvasElement).findByRole("link", {
			name: expectedResult,
		});

		await expect(result).toBeVisible();
	},
};

/** The new name shows in the list, and the focus is back on "Rename". */
export const Renamed: Story = {
	...withNew(() => holding(named("Old software"))),
	play: async () => {
		await press("Rename Old software");
		await enterName("Large software");
		const result = await screen.findByRole("button", {
			name: "Rename Large software",
		});

		await waitFor(() => expect(result).toHaveFocus());
	},
};

/** Another tab deleted the screen, so it leaves the list. The focus goes to the section. */
export const RenamedButGone: Story = {
	...withNew(() => ({
		...holding(),
		listScreens: async () => [named("Small airlines")],
	})),
	play: async ({ canvasElement }) => {
		await press("Rename Small airlines");
		await enterName("Large airlines");
		await within(canvasElement).findByText(/^You have no saved screens/);
		const result = canvasElement.querySelector("section");

		await waitFor(() => expect(result).toHaveFocus());
	},
};
