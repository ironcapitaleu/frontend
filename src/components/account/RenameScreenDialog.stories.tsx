import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import type { RenameResult } from "@/hooks/useSavedScreens";
import { inMemorySavedItems } from "@/test/fixtures/savedItems/in-memory";
import { fakeSavedScreen } from "@/test/fixtures/savedItems/screens";
import { RenameScreenDialog } from "./RenameScreenDialog";

/** Records each request and gives it the answer `result`. */
const answering = (result: RenameResult) =>
	fn(async (): Promise<RenameResult> => result);

/** The dialog that renames a saved screen, with the button that opens it. */
const meta: Meta<typeof RenameScreenDialog> = {
	title: "Components/Account/RenameScreenDialog",
	component: RenameScreenDialog,
	tags: ["autodocs"],
	args: { screen: fakeSavedScreen, onRename: answering("renamed") },
	render: function Render(args) {
		const [open, setOpen] = useState(false);
		const list = useRef<HTMLElement>(null);
		return (
			<section ref={list} tabIndex={-1} aria-label="Saved screens">
				<Button variant="outline" onClick={() => setOpen(true)}>
					Rename
				</Button>
				<RenameScreenDialog
					{...args}
					open={open}
					onOpenChange={setOpen}
					focusAfterGone={list}
				/>
				<Toaster />
			</section>
		);
	},
};

export default meta;
type Story = StoryObj<typeof RenameScreenDialog>;

/** Opens the dialog and returns its queries. The dialog renders outside the canvas. */
const openDialog = async (canvasElement: HTMLElement) => {
	await userEvent.click(
		within(canvasElement).getByRole("button", { name: "Rename" }),
	);
	return within(await screen.findByRole("alertdialog"));
};

/** Replaces the name in the open dialog and sends it. */
const submit = async (dialog: ReturnType<typeof within>, name: string) => {
	const input = dialog.getByRole("textbox", { name: "Name" });
	await userEvent.clear(input);
	await userEvent.type(input, `${name}{Enter}`);
};

/** Waits until the dialog has left the page. */
const dialogGone = () =>
	waitFor(() => {
		if (screen.queryByRole("alertdialog")) throw new Error("still open");
	});

/** The field holds the current name. */
export const Open: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = fakeSavedScreen.name;

		const dialog = await openDialog(canvasElement);
		const result = dialog.getByRole("textbox", { name: "Name" });

		await expect(result).toHaveValue(expectedResult);
	},
};

/** The dialog on a phone. */
export const OpenOnPhone: Story = {
	...Open,
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

const gateway = inMemorySavedItems([], [fakeSavedScreen]);

/** The rename works, so the dialog closes and a toast shows the new name. */
export const Renamed: Story = {
	args: {
		onRename: async ({ id }, name) => {
			await gateway.renameScreen(id, name);
			return "renamed";
		},
	},
	play: async ({ canvasElement }) => {
		const expectedResult = {
			toast: "The screen is now called “High margins”.",
			saved: ["High margins"],
		};

		await submit(await openDialog(canvasElement), "  High margins ");
		const toast = await screen.findByText(/^The screen is now called/);
		await dialogGone();
		const result = {
			toast: toast.textContent,
			saved: (await gateway.listScreens()).map(({ name }) => name),
		};

		await expect(result).toEqual(expectedResult);
	},
};

const requests = answering("renamed");

/** A second Enter, while the dialog closes, sends no second request. */
export const RenamedByDoubleEnter: Story = {
	args: { onRename: requests },
	play: async ({ canvasElement }) => {
		requests.mockClear();
		const expectedResult = { formOnPage: true, requests: 1 };
		const dialog = await openDialog(canvasElement);
		const { form } = dialog.getByRole<HTMLInputElement>("textbox");

		await submit(dialog, "Cheap insurers");
		await screen.findByText("The screen is now called “Cheap insurers”.");
		const formOnPage = form?.isConnected;
		form?.requestSubmit();
		await dialogGone();
		const result = { formOnPage, requests: requests.mock.calls.length };

		await expect(result).toEqual(expectedResult);
	},
};

/** An empty name shows an error, and the dialog sends no request. */
export const EmptyName: Story = {
	args: { onRename: requests },
	play: async ({ canvasElement }) => {
		requests.mockClear();
		const expectedResult = {
			error: "Enter a name of 1 to 100 characters.",
			requests: 0,
		};

		const dialog = await openDialog(canvasElement);
		await submit(dialog, " ");
		const result = {
			error: (await dialog.findByRole("alert")).textContent,
			requests: requests.mock.calls.length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The request runs. Both buttons are off, and Escape does not close the dialog. */
export const Pending: Story = {
	args: { onRename: () => new Promise(() => {}) },
	play: async ({ canvasElement }) => {
		const expectedResult = { open: true, buttonsOff: [true, true] };
		await submit(await openDialog(canvasElement), "High margins");

		await userEvent.keyboard("{Escape}");
		const dialog = screen.getByRole("alertdialog");
		const result = {
			// A closing dialog stays on the page for a moment.
			open: dialog.hasAttribute("data-open"),
			buttonsOff: within(dialog)
				.getAllByRole("button")
				.map((button) => button.matches(":disabled, [aria-disabled=true]")),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The request fails, so the dialog stays open and keeps the new name. */
export const Failed: Story = {
	args: { onRename: answering("failed") },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			error: "The request did not work. Try again.",
			name: "High margins",
		};

		const dialog = await openDialog(canvasElement);
		await submit(dialog, "High margins");
		const result = {
			error: (await dialog.findByRole("alert")).textContent,
			name: dialog.getByRole<HTMLInputElement>("textbox").value,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The screen was deleted in another tab, so the dialog closes and a toast says so. */
export const Gone: Story = {
	args: {
		screen: { ...fakeSavedScreen, name: "Cheap banks" },
		onRename: answering("gone"),
	},
	play: async ({ canvasElement }) => {
		await submit(await openDialog(canvasElement), "High margins");
		await screen.findByText("“Cheap banks” is no longer saved.");
		const result = within(canvasElement).getByRole("region", {
			name: "Saved screens",
		});

		await waitFor(() => expect(result).toHaveFocus());
	},
};

/** "Cancel" gives the focus back to the button that opened the dialog. */
export const Canceled: Story = {
	play: async ({ canvasElement }) => {
		const dialog = await openDialog(canvasElement);

		await userEvent.click(dialog.getByRole("button", { name: "Cancel" }));
		const result = within(canvasElement).getByRole("button", {
			name: "Rename",
			hidden: true,
		});

		await waitFor(() => expect(result).toHaveFocus());
	},
};
