import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import { expect, within } from "storybook/test";

import { Toaster } from "@/components/ui/sonner";
import { ScreenerSourceProvider } from "@/contexts/ScreenerSourceContext";
import type { ScreenerSource } from "@/lib/screener/source";
import { alwaysFailingSavedItems } from "../../test/fixtures/savedItems/always-failing";
import {
	DATED_SCREENER_ROWS,
	fakeSavedCompanies,
} from "../../test/fixtures/savedItems/companies";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { fakeSavedScreens } from "../../test/fixtures/savedItems/screens";
import { SavedItems } from "./SavedItems";

const source: ScreenerSource = {
	load: async () => ({ asOf: "2026-10-30", rows: DATED_SCREENER_ROWS }),
};

const filled = () => inMemorySavedItems(fakeSavedCompanies, fakeSavedScreens);

/** The saved items of an account. The saves and the filing dates are sample data. */
const meta: Meta<typeof SavedItems> = {
	title: "Components/Account/SavedItems",
	component: SavedItems,
	tags: ["autodocs"],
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
type Story = StoryObj<typeof SavedItems>;

/** The companies come first, and the screens follow below them. */
export const Default: Story = {
	// A new gateway on each mount lets the story run again after a removal.
	render: function WithNewGateway() {
		const [gateway] = useState(filled);
		return <SavedItems gateway={gateway} />;
	},
	play: async ({ canvasElement }) => {
		const expectedResult = ["Companies", "Screens"];
		const canvas = within(canvasElement);

		await canvas.findByRole("table");
		await canvas.findAllByText("companies");
		const result = canvas
			.getAllByRole("heading", { level: 2 })
			.map((heading) => heading.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** A new account. Each section says how to save the first item. */
export const Empty: Story = {
	args: { gateway: inMemorySavedItems() },
	play: async ({ canvasElement }) => {
		const expectedResult = 2;

		const result = await within(canvasElement).findAllByText(/^You have no/);

		await expect(result).toHaveLength(expectedResult);
	},
};

/** During the load, rows hold the place of both lists. */
export const Loading: Story = {
	args: {
		gateway: {
			...filled(),
			listCompanies: () => new Promise(() => {}),
			listScreens: () => new Promise(() => {}),
		},
	},
	play: async ({ canvasElement }) => {
		const expectedResult = 2;

		const result = within(canvasElement).getAllByRole("status");

		await expect(result).toHaveLength(expectedResult);
	},
};

/** Neither list loaded. Each section has its own "Try again". */
export const Failed: Story = {
	args: { gateway: alwaysFailingSavedItems() },
	play: async ({ canvasElement }) => {
		const expectedResult = 2;

		const result = await within(canvasElement).findAllByRole("button", {
			name: "Try again",
		});

		await expect(result).toHaveLength(expectedResult);
	},
};

/** The companies did not load. The screens stay in place. */
export const CompaniesFailed: Story = {
	args: {
		gateway: {
			...filled(),
			listCompanies: async () => {
				throw new Error("offline");
			},
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await canvas.findByText("Your saved companies did not load.");
		const result = await canvas.findByRole("link", {
			name: fakeSavedScreens[0].name,
		});

		await expect(result).toBeVisible();
	},
};

/** The screens did not load. The companies stay in place. */
export const ScreensFailed: Story = {
	args: {
		gateway: {
			...filled(),
			listScreens: async () => {
				throw new Error("offline");
			},
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await canvas.findByText("Your saved screens did not load.");
		const result = await canvas.findByRole("table");

		await expect(result).toBeVisible();
	},
};
