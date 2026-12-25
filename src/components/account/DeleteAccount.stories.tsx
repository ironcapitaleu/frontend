import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { failSlowly } from "../../test/failSlowly";
import { alwaysDeletingAccount } from "../../test/fixtures/account/always-deleting";
import { alwaysFailingAccount } from "../../test/fixtures/account/always-failing";
import { DeleteAccount } from "./DeleteAccount";

const EMAIL = "ada@example.com";

/** The card that deletes the account, with its dialog. The email is sample data. */
const meta: Meta<typeof DeleteAccount> = {
	title: "Components/Account/DeleteAccount",
	component: DeleteAccount,
	tags: ["autodocs"],
	args: { email: EMAIL, gateway: alwaysDeletingAccount(), onDeleted: fn() },
	decorators: [
		(Story) => (
			<MemoryRouter>
				<Story />
			</MemoryRouter>
		),
	],
};

export default meta;
type Story = StoryObj<typeof DeleteAccount>;

/** Opens the dialog and returns its queries. The dialog renders outside the canvas. */
const openDialog = async (canvasElement: HTMLElement) => {
	await userEvent.click(
		within(canvasElement).getByRole("button", { name: "Delete account" }),
	);
	return within(await screen.findByRole("alertdialog"));
};

/** Opens the dialog, types `phrase`, and sends it. */
const confirm = async (canvasElement: HTMLElement, phrase: string) => {
	const dialog = await openDialog(canvasElement);
	await userEvent.type(dialog.getByRole("textbox"), `${phrase}{Enter}`);
	return dialog;
};

/** The card at rest. */
export const Default: Story = {};

/** The dialog opens with "Delete account" turned off. */
export const Open: Story = {
	play: async ({ canvasElement }) => {
		const dialog = await openDialog(canvasElement);

		const result = dialog.getByRole("button", { name: "Delete account" });

		await expect(result).toBeDisabled();
	},
};

/** The typed email turns "Delete account" on. Upper case counts as the same. */
export const Confirmed: Story = {
	play: async ({ canvasElement }) => {
		const dialog = await openDialog(canvasElement);
		await userEvent.type(
			dialog.getByRole("textbox", { name: `Type ${EMAIL} to confirm` }),
			"Ada@Example.com",
		);

		const result = dialog.getByRole("button", { name: "Delete account" });

		await expect(result).toBeEnabled();
	},
};

/** An account without an email asks for a word, so the empty field confirms nothing. */
export const NoEmail: Story = {
	args: { email: "" },
	play: async ({ canvasElement }) => {
		const dialog = await openDialog(canvasElement);
		await dialog.findByRole("textbox", { name: "Type delete to confirm" });

		const result = dialog.getByRole("button", { name: "Delete account" });

		await expect(result).toBeDisabled();
	},
};

/** While the request runs, "Keep account" is turned off. */
export const Deleting: Story = {
	args: { gateway: { deleteAccount: () => new Promise(() => {}) } },
	play: async ({ canvasElement }) => {
		const dialog = await confirm(canvasElement, EMAIL);
		await dialog.findByRole("button", { name: "Deleting…" });

		const result = dialog.getByRole("button", { name: "Keep account" });

		await expect(result).toBeDisabled();
	},
};

/** The answer got lost, so the dialog does not promise to keep the account. */
export const UnknownResult: Story = {
	args: { gateway: alwaysFailingAccount(new TypeError("No answer")) },
	play: async ({ canvasElement }) => {
		const dialog = await confirm(canvasElement, EMAIL);

		const result = await dialog.findByRole("button", { name: "Close" });

		await expect(result).toBeEnabled();
	},
};

/** The deletion fails, and the pressed button still has the focus. */
export const KeepsFocusAfterFailure: Story = {
	args: { gateway: { deleteAccount: () => failSlowly() } },
	play: async ({ canvasElement }) => {
		const dialog = await openDialog(canvasElement);
		await userEvent.type(dialog.getByRole("textbox"), EMAIL);

		await userEvent.click(
			dialog.getByRole("button", { name: "Delete account" }),
		);
		const result = await dialog.findByRole("button", { name: "Try again" });

		await expect(result).toHaveFocus();
	},
};

const deleteOnce = fn(() => new Promise<void>(() => {}));

/** A second Enter during the request sends no second request. */
export const DoubleEnter: Story = {
	args: { gateway: { deleteAccount: deleteOnce } },
	play: async ({ canvasElement }) => {
		deleteOnce.mockClear();
		const expectedResult = 1;

		const dialog = await confirm(canvasElement, EMAIL);
		await dialog.findByRole("button", { name: "Deleting…" });
		await userEvent.keyboard("{Enter}");
		const result = deleteOnce.mock.calls.length;

		await expect(result).toBe(expectedResult);
	},
};

/** The dialog keeps the word "Close" until it is gone. */
export const UnknownResultClosed: Story = {
	args: UnknownResult.args,
	play: async ({ canvasElement }) => {
		const labels = new Set<string | null>();
		const dialog = await confirm(canvasElement, EMAIL);
		const button = await dialog.findByRole("button", { name: "Close" });
		const observer = new MutationObserver(() => labels.add(button.textContent));
		observer.observe(document.body, {
			attributes: true,
			childList: true,
			subtree: true,
		});

		const expectedResult = ["Close"];

		await userEvent.click(button);
		await waitFor(() => {
			if (screen.queryByRole("alertdialog")) throw new Error("still open");
		});
		observer.disconnect();
		const result = [...labels];

		await expect(result).toEqual(expectedResult);
	},
};

/** A dialog that opens again while it fades out starts without the old message. */
export const OpenedAgain: Story = {
	args: UnknownResult.args,
	play: async ({ canvasElement }) => {
		const card = within(canvasElement).getByRole("button");
		const dialog = await confirm(canvasElement, EMAIL);
		const button = await dialog.findByRole("button", { name: "Close" });
		// `click()` acts at once, so the second opening lands inside the fade of 100 ms.
		button.click();
		await waitFor(() => {
			if (button.closest("[data-open]")) throw new Error("still open");
		});
		card.click();

		const result = await screen.findByRole("button", { name: "Keep account" });

		await expect(result).toBeEnabled();
	},
};
