import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { InvalidSignInCode } from "../../lib/auth/errors";
import type { AuthOutcome } from "../../lib/auth/gateway";
import { render, screen, waitFor } from "../../test/render";
import { ChangeEmailDialog } from "./ChangeEmailDialog";

/** Renders the button with spies that succeed, opens the dialog, and sends `email`. */
async function sendTo(
	email: string,
	confirm: () => Promise<AuthOutcome> = async () => ({ error: null }),
) {
	const user = userEvent.setup();
	const onSendCode = vi.fn(async () => ({ error: null }));
	const onConfirm = vi.fn(confirm);
	const onChanged = vi.fn();
	render(
		<ChangeEmailDialog
			currentEmail="ada@example.com"
			onSendCode={onSendCode}
			onConfirm={onConfirm}
			onChanged={onChanged}
		/>,
	);
	await user.click(screen.getByRole("button", { name: "Change" }));
	await user.type(await screen.findByRole("textbox"), `${email}{Enter}`);
	return { user, onSendCode, onConfirm, onChanged };
}

describe("ChangeEmailDialog", () => {
	it("should send no code when the text is no email address", async () => {
		const expectedResult = 0;

		const { onSendCode } = await sendTo("ada");
		const result = onSendCode.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should refuse the address when the account already has it", async () => {
		const expectedResult = "This is already your email address.";

		await sendTo("ADA@example.com");
		const result = screen.getByRole("alert");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should report the new address when the code is right", async () => {
		const expectedResult = [["ada.new@example.com"]];

		const { user, onChanged } = await sendTo("ada.new@example.com");
		await user.type(
			await screen.findByRole("textbox", { name: "Code" }),
			"123 456{Enter}",
		);
		await waitFor(() => {
			if (screen.queryByRole("alertdialog")) throw new Error("still open");
		});
		const result = onChanged.mock.calls.map(([email]) => [email.value]);

		expect(result).toEqual(expectedResult);
	});

	it("should confirm the address of the first step when the code has a space", async () => {
		const expectedResult = ["ada.new@example.com", "123456"];

		const { user, onConfirm } = await sendTo("ada.new@example.com");
		await user.type(
			await screen.findByRole("textbox", { name: "Code" }),
			"123 456{Enter}",
		);
		const [[email, code]] = onConfirm.mock.calls as unknown as [
			[{ value: string }, string],
		];
		const result = [email.value, code];

		expect(result).toEqual(expectedResult);
	});

	it("should send no request when the code is too short", async () => {
		const expectedResult = 0;

		const { user, onConfirm } = await sendTo("ada.new@example.com");
		await user.type(
			await screen.findByRole("textbox", { name: "Code" }),
			"12345{Enter}",
		);
		const result = onConfirm.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should report no change when the code is refused", async () => {
		const expectedResult = 0;

		const { user, onChanged } = await sendTo(
			"ada.new@example.com",
			async () => ({ error: new InvalidSignInCode() }),
		);
		await user.type(
			await screen.findByRole("textbox", { name: "Code" }),
			"123456{Enter}",
		);
		await screen.findByRole("alert");
		const result = onChanged.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should start at an empty first step when the dialog opens again", async () => {
		const expectedResult = "";

		const { user } = await sendTo("ada.new@example.com");
		await screen.findByRole("textbox", { name: "Code" });
		await user.click(screen.getByRole("button", { name: "Cancel" }));
		await user.click(await screen.findByRole("button", { name: "Change" }));
		const result = await screen.findByRole("textbox", { name: "New email" });

		expect(result).toHaveValue(expectedResult);
	});

	it("should show no old error when the dialog opens again", async () => {
		const expectedResult = null;

		const { user } = await sendTo("ada");
		await user.click(screen.getByRole("button", { name: "Cancel" }));
		await user.click(await screen.findByRole("button", { name: "Change" }));
		await screen.findByRole("textbox", { name: "New email" });
		const result = screen.queryByRole("alert");

		expect(result).toBe(expectedResult);
	});
});
