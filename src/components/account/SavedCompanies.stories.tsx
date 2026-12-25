import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";

import { Toaster } from "@/components/ui/sonner";
import { ScreenerSourceProvider } from "@/contexts/ScreenerSourceContext";
import { useScreenerSnapshot } from "@/hooks/useScreenerSnapshot";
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

const failingSource: ScreenerSource = {
	load: async () => {
		throw new Error("offline");
	},
};

const allCompanies = () => inMemorySavedItems(fakeSavedCompanies);

/** The section with a load of its own. */
function Section({ gateway }: { gateway: SavedItemsGateway }) {
	return <SavedCompanies gateway={gateway} figures={useScreenerSnapshot()} />;
}

/** Creates the gateway on each mount, so a story that changes it can run again. */
function WithNewGateway({ create }: { create: () => SavedItemsGateway }) {
	const [gateway] = useState(create);
	return <Section gateway={gateway} />;
}

/** The saved companies of an account. The saves and the filing dates are sample data. */
const meta: Meta<typeof SavedCompanies> = {
	title: "Components/Account/SavedCompanies",
	component: SavedCompanies,
	tags: ["autodocs"],
	args: { gateway: allCompanies() },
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
	play: async ({ canvasElement }) => {
		const expectedResult = "Loading the saved companies";

		const result = within(canvasElement).getByRole("status");

		await expect(result).toHaveAccessibleName(expectedResult);
	},
};

/** The companies did not load. */
export const Failed: Story = { args: { gateway: alwaysFailingSavedItems() } };

/** The companies loaded, but their figures did not. */
export const FiguresFailed: Story = {
	render: () => (
		<ScreenerSourceProvider source={failingSource}>
			<WithNewGateway create={allCompanies} />
		</ScreenerSourceProvider>
	),
	play: async ({ canvasElement }) => {
		const expectedResult = "The figures of your saved companies did not load.";

		const result = await within(canvasElement).findByRole("alert");

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** "Remove" takes the company off the list, and the focus goes to the list. */
export const Removed: Story = {
	render: () => <WithNewGateway create={allCompanies} />,
	play: async ({ canvasElement }) => {
		await pressRemove(canvasElement, "ALPHABET INC.");

		await findToast("ALPHABET INC. is removed.");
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

/** After a removal in a list taller than its frame, the scroll position stays. */
export const RemovedFromLongList: Story = {
	render: () => (
		<div className="h-64 overflow-y-auto" data-testid="frame">
			<WithNewGateway create={allCompanies} />
		</div>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const button = await canvas.findByRole("button", {
			name: "Remove META PLATFORMS, INC.",
		});
		const frame = canvas.getByTestId("frame");
		// The top of the list shows. Only then does the focus scroll by default.
		const expectedResult = 20;
		frame.scrollTop = expectedResult;

		button.click();
		await findToast("META PLATFORMS, INC. is removed.");
		const result = frame.scrollTop;

		await expect(result).toBe(expectedResult);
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

/** "Undo" fails, so the company stays off the list and a toast offers another try. */
export const RestoreFailed: Story = {
	render: () => (
		<WithNewGateway
			create={() => ({
				...allCompanies(),
				saveCompany: alwaysFailingSavedItems().saveCompany,
			})}
		/>
	),
	play: async ({ canvasElement }) => {
		const expectedResult = "AMAZON COM INC was not saved.Try again";
		await pressRemove(canvasElement, "AMAZON COM INC");
		const toast = await findToast("AMAZON COM INC is removed.");

		await userEvent.click(within(toast).getByRole("button", { name: "Undo" }));
		const result = await findToast("AMAZON COM INC was not saved.");

		await expect(result).toHaveTextContent(expectedResult);
	},
};
