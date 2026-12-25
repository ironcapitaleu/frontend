import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, fn, screen, userEvent, within } from "storybook/test";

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

/** An account without an email asks for the word "delete". */
export const NoEmail: Story = {
	args: { email: null },
	play: async ({ canvasElement }) => {
		const dialog = await openDialog(canvasElement);

		await userEvent.type(
			dialog.getByRole("textbox", { name: "Type delete to confirm" }),
			"delete",
		);

		const result = dialog.getByRole("button", { name: "Delete account" });

		await expect(result).toBeEnabled();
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

/** The deletion failed, and the account is as before. */
export const Failed: Story = {
	args: { gateway: alwaysFailingAccount() },
	play: async ({ canvasElement }) => {
		const expectedResult =
			"Your account was not deleted.Nothing changed. Try again, or write to us if it fails again.";

		const dialog = await confirm(canvasElement, EMAIL);
		const result = await dialog.findByRole("alert");

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** The connection broke, so nobody knows whether the account is gone. */
export const UnknownResult: Story = {
	args: { gateway: alwaysFailingAccount(new TypeError("Failed to fetch")) },
	play: async ({ canvasElement }) => {
		const expectedResult =
			"We do not know if the deletion worked.Try again, or write to us if it fails again.";

		const dialog = await confirm(canvasElement, EMAIL);
		const result = await dialog.findByRole("alert");

		await expect(result).toHaveTextContent(expectedResult);
	},
};
