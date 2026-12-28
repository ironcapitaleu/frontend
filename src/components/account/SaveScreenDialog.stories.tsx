import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { Toaster } from "@/components/ui/sonner";
import { alwaysFailingSavedItems } from "../../test/fixtures/savedItems/always-failing";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { fakeScreenSettings } from "../../test/fixtures/savedItems/settings";
import { SaveScreenDialog } from "./SaveScreenDialog";

/** The dialog that saves a screen under a name. The settings are sample data. */
const meta: Meta<typeof SaveScreenDialog> = {
	title: "Components/Account/SaveScreenDialog",
	component: SaveScreenDialog,
	tags: ["autodocs"],
	args: {
		gateway: inMemorySavedItems(),
		settings: fakeScreenSettings,
		onRestore: fn(),
	},
	decorators: [
		(Story) => (
			<MemoryRouter>
				<Story />
				<Toaster />
			</MemoryRouter>
		),
	],
};

export default meta;
type Story = StoryObj<typeof SaveScreenDialog>;

const open = async (canvasElement: HTMLElement) => {
	await userEvent.click(
		within(canvasElement).getByRole("button", { name: "Save screen" }),
	);
	return within(await screen.findByRole("alertdialog"));
};

const submitName = async (canvasElement: HTMLElement, name: string) => {
	const dialog = await open(canvasElement);
	await userEvent.type(dialog.getByRole("textbox"), `${name}{Enter}`);
	return dialog;
};

/** The button of a signed-in user. */
export const Default: Story = {};

/** The dialog asks for a name, and the field has the focus. */
export const NameAsked: Story = {
	play: async ({ canvasElement }) => {
		const dialog = await open(canvasElement);

		const result = dialog.getByRole("textbox", { name: "Name" });

		// The dialog moves the focus one frame after it opens.
		await waitFor(() => expect(result).toHaveFocus());
	},
};

/** The dialog on a phone. */
export const NameAskedOnPhone: Story = {
	...NameAsked,
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** The name is empty, so the field shows an error. */
export const NameRefused: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "Enter a name of 1 to 100 characters.";

		const dialog = await submitName(canvasElement, "");
		const result = await dialog.findByRole("alert");

		await expect(result).toHaveTextContent(expectedResult);
	},
};

const saveScreen = fn(inMemorySavedItems().saveScreen);

/** The user cancels and presses Enter while the dialog closes. Nothing is saved. */
export const EnterIgnoredAfterCancel: Story = {
	args: { gateway: { ...inMemorySavedItems(), saveScreen } },
	play: async ({ canvasElement }) => {
		saveScreen.mockClear();
		const expectedResult = { fieldFocused: true, requests: 0 };
		const dialog = await open(canvasElement);
		const field = dialog.getByRole("textbox");

		await userEvent.type(field, "Small insurers{Escape}");
		const fieldFocused = document.activeElement === field;
		await userEvent.keyboard("{Enter}");
		const result = { fieldFocused, requests: saveScreen.mock.calls.length };

		await expect(result).toEqual(expectedResult);
	},
};

/** The save runs, so nothing closes the dialog. */
export const Saving: Story = {
	args: {
		gateway: {
			...inMemorySavedItems(),
			saveScreen: () => new Promise(() => {}),
		},
	},
	play: async ({ canvasElement }) => {
		const expectedResult = "true";

		const dialog = await submitName(canvasElement, "Growing and profitable");
		await dialog.findByRole("button", { name: "Saving…" });

		await userEvent.keyboard("{Escape}");
		// A closing dialog stays on the page while it fades, so the button decides.
		const result = within(canvasElement).getByRole("button", { hidden: true });

		await expect(result).toHaveAttribute("aria-expanded", expectedResult);
	},
};

/** The save did not work, and the dialog keeps the name. */
export const SaveFailed: Story = {
	args: { gateway: alwaysFailingSavedItems() },
	play: async ({ canvasElement }) => {
		const expectedResult = "Growing and profitable";

		const dialog = await submitName(canvasElement, expectedResult);
		await dialog.findByText("The request did not work. Try again.");
		const result = dialog.getByRole("textbox");

		await expect(result).toHaveValue(expectedResult);
	},
};

/** The screen is saved, and the dialog closes. */
export const Saved: Story = {
	play: async ({ canvasElement }) => {
		// Toasts outlive a story, so no other story uses this name.
		const expectedResult = "“Banks with little debt” is saved.";

		await submitName(canvasElement, "Banks with little debt");
		await waitFor(() => {
			if (screen.queryByRole("alertdialog")) throw new Error("still open");
		});
		const result = await screen.findByText(expectedResult);

		await expect(result).toHaveTextContent(expectedResult);
	},
};
