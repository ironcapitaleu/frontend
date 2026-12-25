import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { expect, fn, userEvent, within } from "storybook/test";

import { fakeSavedScreens } from "../../test/fixtures/savedItems/screens";
import { fakeScreenSettings } from "../../test/fixtures/savedItems/settings";
import { GOLD_SCREENER_ROWS } from "../../test/fixtures/screener/screener-rows";
import { SavedScreensList } from "./SavedScreensList";

/** Shows the router state that the page of the screener gets. */
function ReceivedState() {
	return <output>{JSON.stringify(useLocation().state)}</output>;
}

/** Saved screens with the number of companies that each one finds. The screens are sample data. */
const meta: Meta<typeof SavedScreensList> = {
	title: "Components/Account/SavedScreensList",
	component: SavedScreensList,
	tags: ["autodocs"],
	args: {
		screens: fakeSavedScreens,
		rows: GOLD_SCREENER_ROWS,
		removing: new Set<string>(),
		onRename: fn(),
		onDelete: fn(),
	},
	decorators: [
		(Story) => (
			<MemoryRouter>
				<Routes>
					<Route path="/" element={<Story />} />
					<Route path="/screener" element={<ReceivedState />} />
				</Routes>
			</MemoryRouter>
		),
	],
};

export default meta;
type Story = StoryObj<typeof SavedScreensList>;

/** Three screens with the number of companies that each one finds. The last one has no filter. */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = ["5 companies", "1 company", "6 companies"];

		const result = within(canvasElement)
			.getAllByText(/^compan(y|ies)$/)
			.map((unit) => unit.parentElement?.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** Where the filters and the "Rename" button of the last screen stand. */
const placesOf = (canvasElement: HTMLElement) => {
	const canvas = within(canvasElement);
	const button = { name: `Rename ${fakeSavedScreens[2].name}` };
	return {
		filters: canvas.getByText("No filters").getBoundingClientRect(),
		rename: canvas.getByRole("button", button).getBoundingClientRect(),
	};
};

/** On a phone, the number and the buttons stand below the filters. */
export const Mobile: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const { filters, rename } = placesOf(canvasElement);

		await expect(rename.top).toBeGreaterThanOrEqual(filters.bottom);
	},
};

/** From 640 px up, the number and the buttons stand beside the filters. */
export const Tablet: Story = {
	globals: { viewport: { value: "tablet", isRotated: false } },
	play: async ({ canvasElement }) => {
		const { filters, rename } = placesOf(canvasElement);

		await expect(rename.top).toBeLessThan(filters.bottom);
	},
};

/** The rows did not load, so no number shows. */
export const WithoutCounts: Story = {
	args: { rows: null },
	play: async ({ canvasElement }) => {
		const result = within(canvasElement).queryByText(/^compan(y|ies)$/);

		await expect(result).toBeNull();
	},
};

/** The app cannot read the settings of the first screen, so its name is no link and the row says so. */
export const Unreadable: Story = {
	args: {
		screens: [
			{ ...fakeSavedScreens[0], settings: null },
			...fakeSavedScreens.slice(1),
		],
	},
	play: async ({ canvasElement }) => {
		const expectedResult = {
			links: fakeSavedScreens.slice(1).map(({ name }) => name),
			rowSaysSo: true,
		};
		const canvas = within(canvasElement);

		const [firstRow] = canvas.getAllByRole("listitem");
		const result = {
			links: canvas.getAllByRole("link").map((link) => link.textContent),
			rowSaysSo: firstRow.textContent?.includes("We cannot open this screen."),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The removal of the first screen runs, so its buttons are off. */
export const Removing: Story = {
	args: { removing: new Set([fakeSavedScreens[0].id]) },
	play: async ({ canvasElement }) => {
		const { name } = fakeSavedScreens[0];
		const expectedResult = [
			{ name: `Rename ${name}`, opacity: "0.5" },
			{ name: `Delete ${name}`, opacity: "0.5" },
		];

		const result = within(canvasElement)
			.getAllByRole("button")
			.filter((button) => button.getAttribute("aria-disabled") === "true")
			.map((button) => ({
				name: button.getAttribute("aria-label"),
				opacity: getComputedStyle(button).opacity,
			}));

		await expect(result).toEqual(expectedResult);
	},
};

/** The name opens the screener with the settings of the screen. */
export const Opened: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = JSON.stringify({ screen: fakeScreenSettings });
		const canvas = within(canvasElement);

		await userEvent.click(
			canvas.getByRole("link", { name: fakeSavedScreens[0].name }),
		);
		const result = await canvas.findByRole("status");

		await expect(result).toHaveTextContent(expectedResult);
	},
};

const onRename = fn();
const onDelete = fn();

/** Each button hands over its own screen. */
export const Pressed: Story = {
	args: { onRename, onDelete },
	play: async ({ canvasElement }) => {
		const [first, second] = fakeSavedScreens;
		const canvas = within(canvasElement);
		const deleteButton = canvas.getByRole("button", {
			name: `Delete ${second.name}`,
		});
		const expectedResult = [[first], [second, deleteButton]];

		await userEvent.click(
			canvas.getByRole("button", { name: `Rename ${first.name}` }),
		);
		await userEvent.click(deleteButton);
		const result = [onRename.mock.lastCall, onDelete.mock.lastCall];

		await expect(result).toEqual(expectedResult);
	},
};
