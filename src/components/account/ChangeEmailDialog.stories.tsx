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

/** The text is no email address, so the field is marked. */
export const EmailRefused: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "true";

		const dialog = await submitEmail(canvasElement, "ada");
		await dialog.findByText("Enter a valid email address.");
		// `toBeInvalid` also passes without the mark, because the browser checks an
		// email field itself.
		const result = dialog
			.getByRole("textbox", { name: "New email" })
			.getAttribute("aria-invalid");

		await expect(result).toBe(expectedResult);
	},
};

/** The mail cannot be sent. The address is fine, so the field is not marked. */
export const SendingFailed: Story = {
	args: {
		onSendCode: async () => ({
			error: new FailedAuthRequest("Auth service unavailable"),
		}),
	},
	play: async ({ canvasElement }) => {
		const expectedResult = "false";

		const dialog = await submitEmail(canvasElement, "ada.new@example.com");
		await dialog.findByText("Auth service unavailable");

		const result = dialog.getByRole("textbox", { name: "New email" });

		await expect(result).toHaveAttribute("aria-invalid", expectedResult);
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

/** The code is wrong or too old, so the field is marked. */
export const CodeRefused: Story = {
	args: {
		onConfirm: async () => ({
			error: new InvalidSignInCode("Token has expired or is invalid"),
		}),
	},
	play: async ({ canvasElement }) => {
		const expectedResult = "true";

		const dialog = await submitCode(canvasElement, "123456");
		await dialog.findByText("Token has expired or is invalid");

		const result = dialog.getByRole("textbox", { name: "Code" });

		await expect(result).toHaveAttribute("aria-invalid", expectedResult);
	},
};

const sendCode = fn(succeed);

/** The user cancels and presses Enter while the dialog closes. No mail is sent. */
export const EnterIgnoredAfterCancel: Story = {
	args: { onSendCode: sendCode },
	play: async ({ canvasElement }) => {
		sendCode.mockClear();
		const expectedResult = { fieldFocused: true, requests: 0 };
		const dialog = await openDialog(canvasElement);
		const field = dialog.getByRole("textbox");

		await userEvent.type(field, "ada.new@example.com{Escape}");
		const fieldFocused = document.activeElement === field;
		await userEvent.keyboard("{Enter}");
		const result = { fieldFocused, requests: sendCode.mock.calls.length };

		await expect(result).toEqual(expectedResult);
	},
};

/** A dialog that opens again while it fades out starts with an empty field. */
export const OpenedAgain: Story = {
	play: async ({ canvasElement }) => {
		const change = within(canvasElement).getByRole("button");
		const dialog = await openDialog(canvasElement);
		await userEvent.type(dialog.getByRole("textbox"), "ada.new");
		const cancel = dialog.getByRole("button", { name: "Cancel" });
		// `click()` acts at once, so the second opening lands inside the fade of 100 ms.
		cancel.click();
		await waitFor(() => {
			if (cancel.closest("[data-open]")) throw new Error("still open");
		});
		change.click();

		const result = () => screen.getByRole("textbox", { name: "New email" });

		// The empty field replaces the old one a moment after the click.
		await waitFor(() => expect(result()).toHaveValue(""));
	},
};
