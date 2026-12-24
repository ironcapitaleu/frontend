import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";

import { Toaster } from "@/components/ui/sonner";
import type { SavedItemsGateway } from "@/lib/savedItems/gateway";
import { alwaysFailingSavedItems } from "../../test/fixtures/savedItems/always-failing";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { SaveCompanyButton } from "./SaveCompanyButton";

/** Creates the gateway on each mount, so a story that changes it can run again. */
function WithNewGateway({
	create,
	name,
}: {
	create: () => SavedItemsGateway;
	name: string;
}) {
	const [gateway] = useState(create);
	return (
		<>
			<SaveCompanyButton
				gateway={gateway}
				company={{ cik: "0000320187", name }}
			/>
			<Toaster />
		</>
	);
}

const holdingTheCompany = () =>
	inMemorySavedItems([{ cik: "0000320187", savedAt: new Date("2026-12-01") }]);

/** A gateway whose first save fails. */
function failingOnce(): SavedItemsGateway {
	const working = inMemorySavedItems();
	let saves = 0;
	return {
		...working,
		saveCompany: (cik) => {
			saves += 1;
			return saves === 1
				? alwaysFailingSavedItems().saveCompany(cik)
				: working.saveCompany(cik);
		},
	};
}

/** A gateway whose save takes a moment, as a real request does. */
function savingSlowly(): SavedItemsGateway {
	const working = inMemorySavedItems();
	return {
		...working,
		saveCompany: async (cik) => {
			await new Promise((done) => setTimeout(done, 200));
			return working.saveCompany(cik);
		},
	};
}

/** The button that saves a company, for a signed-in user. The saved items are sample data. */
const meta: Meta<typeof WithNewGateway> = {
	title: "Components/Account/SaveCompanyButton",
	component: WithNewGateway,
	tags: ["autodocs"],
	args: { create: () => inMemorySavedItems(), name: "NIKE, Inc." },
};

export default meta;
type Story = StoryObj<typeof WithNewGateway>;

/** Finds the button when it is ready for a press. */
const findReady = async (canvasElement: HTMLElement, name: string) => {
	const button = await within(canvasElement).findByRole("button", { name });
	await waitFor(() => {
		if (button.ariaDisabled === "true") throw new Error("still pending");
	});
	return button;
};

/** The company is not saved. */
export const Default: Story = {};

/** The company is saved. */
export const Saved: Story = { args: { create: holdingTheCompany } };

/** The first load runs, so the button waits. */
export const Loading: Story = {
	args: {
		create: () => ({
			...inMemorySavedItems(),
			listCompanies: () => new Promise(() => {}),
		}),
	},
};

/** A press saves the company, and the button keeps the focus. */
export const SavedByPress: Story = {
	args: { create: savingSlowly, name: "Saved by press, Inc." },
	play: async ({ canvasElement, args }) => {
		await userEvent.click(await findReady(canvasElement, `Save ${args.name}`));

		const result = await findReady(canvasElement, `Saved. Remove ${args.name}`);

		await expect(result).toHaveFocus();
	},
};

/** A press on a saved company removes it. */
export const RemovedByPress: Story = {
	args: { create: holdingTheCompany, name: "Removed by press, Inc." },
	play: async ({ canvasElement, args }) => {
		const expectedResult = "Save";

		await userEvent.click(
			await findReady(canvasElement, `Saved. Remove ${args.name}`),
		);
		const result = await findReady(canvasElement, `Save ${args.name}`);

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** The save fails, so a toast offers another try. */
export const SaveFailed: Story = {
	args: { create: alwaysFailingSavedItems, name: "Save failed, Inc." },
	play: async ({ canvasElement, args }) => {
		await userEvent.click(await findReady(canvasElement, `Save ${args.name}`));

		const result = await screen.findByText(`${args.name} was not saved.`);

		await expect(result).toBeInTheDocument();
	},
};

/** "Try again" in the toast saves the company. */
export const SavedByRetry: Story = {
	args: { create: failingOnce, name: "Saved by retry, Inc." },
	play: async ({ canvasElement, args }) => {
		const expectedResult = "Saved";
		await userEvent.click(await findReady(canvasElement, `Save ${args.name}`));
		const failure = await screen.findByText(`${args.name} was not saved.`);
		const toast = failure.closest<HTMLElement>("[data-sonner-toast]");
		if (toast === null) throw new Error("no toast");

		await userEvent.click(
			within(toast).getByRole("button", { name: "Try again" }),
		);
		const result = await findReady(canvasElement, `Saved. Remove ${args.name}`);

		await expect(result).toHaveTextContent(expectedResult);
	},
};
