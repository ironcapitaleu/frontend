import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { FailedAuthRequest, InvalidSignInCode } from "../../lib/auth/errors";
import { ChangeEmailDialog } from "./ChangeEmailDialog";

const succeed = async () => ({ error: null });

/** The dialog that changes the email of the account. The addresses are sample data. */
const meta: Meta<typeof ChangeEmailDialog> = {
	title: "Components/Account/ChangeEmailDialog",
	component: ChangeEmailDialog,
	tags: ["autodocs"],
	args: {
		currentEmail: "ada@example.com",
		onSendCode: succeed,
		onConfirm: succeed,
		onChanged: fn(),
	},
};

export default meta;
type Story = StoryObj<typeof ChangeEmailDialog>;

/** Opens the dialog and returns its queries. The dialog renders outside the canvas. */
const openDialog = async (canvasElement: HTMLElement) => {
	await userEvent.click(
		within(canvasElement).getByRole("button", { name: "Change" }),
	);
	return within(await screen.findByRole("alertdialog"));
};

/** Opens the dialog, types `email`, and sends it. */
const submitEmail = async (canvasElement: HTMLElement, email: string) => {
	const dialog = await openDialog(canvasElement);
	await userEvent.type(dialog.getByRole("textbox"), `${email}{Enter}`);
	return dialog;
};

/** Goes to the second step, types `code`, and sends it. */
const submitCode = async (canvasElement: HTMLElement, code: string) => {
	const dialog = await submitEmail(canvasElement, "ada.new@example.com");
	await userEvent.type(
		await dialog.findByRole("textbox", { name: "Code" }),
		`${code}{Enter}`,
	);
	return dialog;
};

/** The button at rest. */
export const Default: Story = {};

/** The first step asks for the new address. */
export const EmailAsked: Story = {
	play: async ({ canvasElement }) => {
		const dialog = await openDialog(canvasElement);

		const result = dialog.getByRole("textbox", { name: "New email" });

		// The dialog moves the focus one frame after it opens.
		await waitFor(() => expect(result).toHaveFocus());
	},
};

/** The text is no email address, so the field says so. */
export const EmailRefused: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "Enter a valid email address.";

		const dialog = await submitEmail(canvasElement, "ada");
		const result = await dialog.findByRole("alert");

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** The mail cannot be sent. The typed address stays in the field. */
export const SendingFailed: Story = {
	args: {
		onSendCode: async () => ({
			error: new FailedAuthRequest("Auth service unavailable"),
		}),
	},
	play: async ({ canvasElement }) => {
		const expectedResult = "Auth service unavailable";

		const dialog = await submitEmail(canvasElement, "ada.new@example.com");
		const result = await dialog.findByRole("alert");

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** While the mail is sent, "Cancel" is turned off. */
export const Sending: Story = {
	args: { onSendCode: () => new Promise(() => {}) },
	play: async ({ canvasElement }) => {
		const dialog = await submitEmail(canvasElement, "ada.new@example.com");
		await dialog.findByRole("button", { name: "Sending…" });

		const result = dialog.getByRole("button", { name: "Cancel" });

		await expect(result).toBeDisabled();
	},
};

/** The second step asks for the code, and its field has the focus. */
export const CodeAsked: Story = {
	play: async ({ canvasElement }) => {
		const dialog = await submitEmail(canvasElement, "ada.new@example.com");

		const result = await dialog.findByRole("textbox", { name: "Code" });

		await expect(result).toHaveFocus();
	},
};

/** The second step on a phone, with a long address. */
export const Mobile: Story = {
	globals: { viewport: { value: "mobile1" } },
	play: async ({ canvasElement }) => {
		const address = `ada.${"new".repeat(18)}@example.com`;
		const dialog = await submitEmail(canvasElement, address);

		const result = await dialog.findByText(new RegExp(address));

		await waitFor(() => expect(result).toBeVisible());
	},
};

/** The code is wrong or too old. */
export const CodeRefused: Story = {
	args: {
		onConfirm: async () => ({
			error: new InvalidSignInCode("Token has expired or is invalid"),
		}),
	},
	play: async ({ canvasElement }) => {
		const expectedResult = "Token has expired or is invalid";

		const dialog = await submitCode(canvasElement, "123456");
		const result = await dialog.findByRole("alert");

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** The right code closes the dialog. */
export const Changed: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = null;

		await submitCode(canvasElement, "123456");
		await waitFor(() => {
			if (screen.queryByRole("alertdialog")) throw new Error("still open");
		});
		const result = screen.queryByRole("alertdialog");

		await expect(result).toBe(expectedResult);
	},
};
