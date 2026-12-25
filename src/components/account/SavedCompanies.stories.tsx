import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";

import { Toaster } from "@/components/ui/sonner";
import { ScreenerSourceProvider } from "@/contexts/ScreenerSourceContext";
import type { SavedItemsGateway } from "@/lib/savedItems/gateway";
import type { ScreenerSource } from "@/lib/screener/source";
import { alwaysFailingSavedItems } from "../../test/fixtures/savedItems/always-failing";
import {
	DATED_SCREENER_ROWS,
	fakeSavedCompanies,
} from "../../test/fixtures/savedItems/companies";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { SavedCompanies } from "./SavedCompanies";

const source: ScreenerSource = {
	load: async () => ({ asOf: "2026-10-30", rows: DATED_SCREENER_ROWS }),
};

const allCompanies = () => inMemorySavedItems(fakeSavedCompanies);

/** Creates the gateway on each mount, so a story that changes it can run again. */
function WithNewGateway({ create }: { create: () => SavedItemsGateway }) {
	const [gateway] = useState(create);
	return <SavedCompanies gateway={gateway} />;
}

/** The saved companies of an account. The saves and the filing dates are sample data. */
const meta: Meta<typeof SavedCompanies> = {
	title: "Components/Account/SavedCompanies",
	component: SavedCompanies,
	tags: ["autodocs"],
	args: { gateway: allCompanies() },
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
type Story = StoryObj<typeof SavedCompanies>;

const pressRemove = async (canvasElement: HTMLElement, name: string) =>
	userEvent.click(
		await within(canvasElement).findByRole("button", {
			name: `Remove ${name}`,
		}),
	);

/** Finds the toast with `text`. */
const findToast = async (text: string) => {
	const toast = (await screen.findByText(text)).closest<HTMLElement>(
		"[data-sonner-toast]",
	);
	if (toast === null) throw new Error("no toast");
	return toast;
};

/** Six companies, the newest filing first. */
export const Default: Story = {
	render: () => <WithNewGateway create={allCompanies} />,
};

/** On a phone, the ticker, the revenue, and the growth stand under the name. */
export const Mobile: Story = {
	render: () => <WithNewGateway create={allCompanies} />,
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** The data of today does not hold the second company. */
export const CompanyWithoutFigures: Story = {
	args: {
		gateway: inMemorySavedItems([
			fakeSavedCompanies[0],
			{ cik: "0000000009", savedAt: new Date("2026-12-01") },
		]),
	},
};

/** An account with no saved company. */
export const Empty: Story = { args: { gateway: inMemorySavedItems() } };

/** During the load, rows hold the place of the companies. */
export const Loading: Story = {
	args: {
		gateway: {
			...inMemorySavedItems(),
			listCompanies: () => new Promise(() => {}),
		},
	},
};

/** The companies did not load. */
export const Failed: Story = { args: { gateway: alwaysFailingSavedItems() } };

/** "Remove" takes the company off the list, and the focus goes to the list. */
export const Removed: Story = {
	render: () => <WithNewGateway create={allCompanies} />,
	play: async ({ canvasElement }) => {
		await pressRemove(canvasElement, "Alphabet Inc.");

		await findToast("Alphabet Inc. is removed.");
		const result = within(canvasElement).getByRole("region", {
			name: "Saved companies",
		});

		await waitFor(() => expect(result).toHaveFocus());
	},
};

/** "Undo" in the toast brings the company back to its place. */
export const Restored: Story = {
	render: () => <WithNewGateway create={allCompanies} />,
	play: async ({ canvasElement }) => {
		const expectedResult = "MICROSOFT CORP";
		await pressRemove(canvasElement, expectedResult);
		const toast = await findToast(`${expectedResult} is removed.`);

		await userEvent.click(within(toast).getByRole("button", { name: "Undo" }));
		await findToast(`${expectedResult} is saved.`);
		// The first row holds the column heads.
		const result = within(canvasElement).getAllByRole("row")[2];

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** The removal fails, so the company stays and a toast offers another try. */
export const RemoveFailed: Story = {
	args: {
		gateway: {
			...alwaysFailingSavedItems(),
			listCompanies: async () => fakeSavedCompanies,
		},
	},
	play: async ({ canvasElement }) => {
		const expectedResult = "NVIDIA CORP was not removed.Try again";

		await pressRemove(canvasElement, "NVIDIA CORP");
		const result = await findToast("NVIDIA CORP was not removed.");

		await expect(result).toHaveTextContent(expectedResult);
	},
};
