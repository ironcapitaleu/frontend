import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";

import { Toaster } from "@/components/ui/sonner";
import { ScreenerSourceProvider } from "@/contexts/ScreenerSourceContext";
import type { SavedItemsGateway, SavedScreen } from "@/lib/savedItems/gateway";
import type { ScreenerSource } from "@/lib/screener/source";
import { alwaysFailingSavedItems } from "../../test/fixtures/savedItems/always-failing";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { fakeSavedScreens } from "../../test/fixtures/savedItems/screens";
import { GOLD_SCREENER_ROWS } from "../../test/fixtures/screener/screener-rows";
import { SavedScreens } from "./SavedScreens";

const source: ScreenerSource = {
	load: async () => ({ asOf: "2026-10-30", rows: GOLD_SCREENER_ROWS }),
};

const holding = (...screens: SavedScreen[]) => inMemorySavedItems([], screens);

/** Toasts outlive a story, so each story that shows one names its screen. */
const named = (name: string): SavedScreen => ({ ...fakeSavedScreens[0], name });

/** Creates the gateway on each mount, so a story that changes it can run again. */
function WithNewGateway({ create }: { create: () => SavedItemsGateway }) {
	const [gateway] = useState(create);
	return <SavedScreens gateway={gateway} />;
}

/** The saved screens of an account. The screens are sample data. */
const meta: Meta<typeof SavedScreens> = {
	title: "Components/Account/SavedScreens",
	component: SavedScreens,
	tags: ["autodocs"],
	args: { gateway: holding(...fakeSavedScreens) },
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

		const result = await within(canvasElement).findByRole("link", {
			name: "Open the screener",
		});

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
	render: () => (
		<WithNewGateway create={() => holding(named("Cheap retailers"))} />
	),
	play: async ({ canvasElement }) => {
		const expectedResult = "Cheap retailers";

		await press("Delete Cheap retailers");
		await screen.findByText("“Cheap retailers” is deleted.");
		await press("Undo");
		const result = await within(canvasElement).findByRole("link");

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** The new name shows in the list, and the focus is back on "Rename". */
export const Renamed: Story = {
	render: () => (
		<WithNewGateway create={() => holding(named("Old software"))} />
	),
	play: async () => {
		await press("Rename Old software");
		await enterName("Large software");
		const result = await screen.findByRole("button", {
			name: "Rename Large software",
		});

		await waitFor(() => expect(result).toHaveFocus());
	},
};

/** Another tab deleted the screen, so it leaves the list, and the focus goes there. */
export const RenamedButGone: Story = {
	render: () => (
		<WithNewGateway
			create={() => ({
				...holding(),
				listScreens: async () => [named("Small airlines")],
			})}
		/>
	),
	play: async ({ canvasElement }) => {
		await press("Rename Small airlines");
		await enterName("Large airlines");
		await within(canvasElement).findByText(/^You have no saved screens/);
		const result = canvasElement.querySelector("section");

		await waitFor(() => expect(result).toHaveFocus());
	},
};
