import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { Toaster } from "@/components/ui/sonner";
import type { SavedItemsGateway } from "@/lib/savedItems/gateway";
import { alwaysFailingSavedItems } from "../../test/fixtures/savedItems/always-failing";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import {
	SaveCompanyButton,
	type SaveCompanyButtonProps,
} from "./SaveCompanyButton";

/** Creates the gateway on each mount, so a story that changes it can run again. */
function WithNewGateway({
	create,
	company,
}: {
	create: () => SavedItemsGateway;
	company: SaveCompanyButtonProps["company"];
}) {
	const [gateway] = useState(create);
	return <SaveCompanyButton gateway={gateway} company={company} />;
}

const nike = { cik: "0000320187", name: "NIKE, Inc." };

/** A company with its own name, because a toast of an earlier story can still be open. */
const named = (name: string) => ({ ...nike, name });

const holdingTheCompany = () =>
	inMemorySavedItems([{ cik: nike.cik, savedAt: new Date("2026-12-01") }]);

/** A gateway whose first change fails. */
function failingOnce(working: SavedItemsGateway): SavedItemsGateway {
	let changes = 0;
	const next = () => {
		changes += 1;
		return changes === 1 ? alwaysFailingSavedItems() : working;
	};
	return {
		...working,
		saveCompany: (cik) => next().saveCompany(cik),
		removeCompany: (cik) => next().removeCompany(cik),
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
const meta: Meta<typeof SaveCompanyButton> = {
	title: "Components/Account/SaveCompanyButton",
	component: SaveCompanyButton,
	tags: ["autodocs"],
	args: { gateway: inMemorySavedItems(), company: nike },
	decorators: [
		(Story) => (
			<>
				<Story />
				<Toaster />
			</>
		),
	],
};

export default meta;
type Story = StoryObj<typeof SaveCompanyButton>;

/** Finds the button when it is ready for a press. */
const findReady = async (canvasElement: HTMLElement, name: string) => {
	const button = await within(canvasElement).findByRole("button", { name });
	await waitFor(() => {
		if (button.ariaDisabled === "true") throw new Error("still pending");
	});
	return button;
};

/** Finds the toast that starts with `text`. */
const findToast = async (text: string) => {
	const title = await screen.findByText((content) => content.startsWith(text));
	const toast = title.closest<HTMLElement>("[data-sonner-toast]");
	if (toast === null) throw new Error("no toast");
	return toast;
};

const pressTryAgain = async (toast: HTMLElement) =>
	userEvent.click(within(toast).getByRole("button", { name: "Try again" }));

/** The company is not saved. */
export const Default: Story = {
	render: ({ company }) => (
		<WithNewGateway create={() => inMemorySavedItems()} company={company} />
	),
};

/** The company is saved. */
export const Saved: Story = {
	render: ({ company }) => (
		<WithNewGateway create={holdingTheCompany} company={company} />
	),
};

/** The first load runs, so the button waits. */
export const Loading: Story = {
	args: {
		gateway: {
			...inMemorySavedItems(),
			listCompanies: () => new Promise(() => {}),
		},
	},
};

/** A press saves the company, and the button keeps the focus. */
export const SavedByPress: Story = {
	args: { company: named("Saved by press, Inc.") },
	render: ({ company }) => (
		<WithNewGateway create={savingSlowly} company={company} />
	),
	play: async ({ canvasElement, args: { company } }) => {
		await userEvent.click(
			await findReady(canvasElement, `Save ${company.name}`),
		);

		const result = await findReady(
			canvasElement,
			`Saved. Remove ${company.name}`,
		);

		await expect(result).toHaveFocus();
	},
};

/** A press on a saved company removes it. */
export const RemovedByPress: Story = {
	args: { company: named("Removed by press, Inc.") },
	render: ({ company }) => (
		<WithNewGateway create={holdingTheCompany} company={company} />
	),
	play: async ({ canvasElement, args: { company } }) => {
		const expectedResult = "Save";

		await userEvent.click(
			await findReady(canvasElement, `Saved. Remove ${company.name}`),
		);
		const result = await findReady(canvasElement, `Save ${company.name}`);

		await expect(result.textContent).toBe(expectedResult);
	},
};

/** The save fails, so a toast offers another try. */
export const SaveFailed: Story = {
	args: {
		gateway: alwaysFailingSavedItems(),
		company: named("Save failed, Inc."),
	},
	play: async ({ canvasElement, args: { company } }) => {
		const expectedResult = `${company.name} was not saved.Try again`;

		await userEvent.click(
			await findReady(canvasElement, `Save ${company.name}`),
		);
		const result = await findToast(company.name);

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** "Try again" in the toast saves the company. */
export const SavedByRetry: Story = {
	args: { company: named("Saved by retry, Inc.") },
	render: ({ company }) => (
		<WithNewGateway
			create={() => failingOnce(inMemorySavedItems())}
			company={company}
		/>
	),
	play: async ({ canvasElement, args: { company } }) => {
		const expectedResult = `${company.name} is saved.`;
		await userEvent.click(
			await findReady(canvasElement, `Save ${company.name}`),
		);

		await pressTryAgain(await findToast(`${company.name} was not saved.`));
		const result = await findToast(`${company.name} is`);

		await expect(result).toHaveTextContent(expectedResult);
	},
};

const countSave = fn();

/** A double-click on "Try again" sends one request. */
export const SavedByDoubleClick: Story = {
	args: { company: named("Saved by double-click, Inc.") },
	render: ({ company }) => (
		<WithNewGateway
			create={() => {
				const working = inMemorySavedItems();
				return failingOnce({
					...working,
					saveCompany: async (cik) => {
						countSave();
						return working.saveCompany(cik);
					},
				});
			}}
			company={company}
		/>
	),
	play: async ({ canvasElement, args: { company } }) => {
		countSave.mockClear();
		const expectedResult = 1;
		await userEvent.click(
			await findReady(canvasElement, `Save ${company.name}`),
		);
		const failure = await findToast(`${company.name} was not saved.`);

		await userEvent.dblClick(
			within(failure).getByRole("button", { name: "Try again" }),
		);
		await findReady(canvasElement, `Saved. Remove ${company.name}`);
		const result = countSave.mock.calls.length;

		await expect(result).toBe(expectedResult);
	},
};

/** The removal fails, and "Try again" in the toast removes the company. */
export const RemovedByRetry: Story = {
	args: { company: named("Removed by retry, Inc.") },
	render: ({ company }) => (
		<WithNewGateway
			create={() => failingOnce(holdingTheCompany())}
			company={company}
		/>
	),
	play: async ({ canvasElement, args: { company } }) => {
		const expectedResult = `${company.name} is removed.`;
		await userEvent.click(
			await findReady(canvasElement, `Saved. Remove ${company.name}`),
		);

		await pressTryAgain(await findToast(`${company.name} was not removed.`));
		const result = await findToast(`${company.name} is`);

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** A new change closes the toast of the failed save when it starts, so its "Try again" is gone. */
export const FailureClosedByNewChange: Story = {
	args: { company: named("Failure closed, Inc.") },
	render: ({ company }) => (
		<WithNewGateway
			create={() =>
				failingOnce({
					...inMemorySavedItems(),
					saveCompany: () => new Promise(() => {}),
				})
			}
			company={company}
		/>
	),
	play: async ({ canvasElement, args: { company } }) => {
		const expectedResult = false;
		await userEvent.click(
			await findReady(canvasElement, `Save ${company.name}`),
		);
		const failure = await findToast(`${company.name} was not saved.`);

		await userEvent.click(
			await findReady(canvasElement, `Save ${company.name}`),
		);

		await waitFor(() => expect(failure.isConnected).toBe(expectedResult));
	},
};
