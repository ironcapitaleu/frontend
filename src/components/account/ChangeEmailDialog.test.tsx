import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FALLBACK_AUTH_ERROR } from "../../hooks/useAuthAction";
import { FailedAuthRequest, InvalidSignInCode } from "../../lib/auth/errors";
import { render, screen, waitFor } from "../../test/render";
import {
	ChangeEmailDialog,
	type ChangeEmailDialogProps,
} from "./ChangeEmailDialog";

/** Renders the button with spies that succeed, opens the dialog, and sends `email`. */
async function sendTo(
	email: string,
	confirm: ChangeEmailDialogProps["onConfirm"] = async () => ({ error: null }),
) {
	const user = userEvent.setup();
	const onConfirm = vi.fn(confirm);
	const onChanged = vi.fn();
	render(
		<ChangeEmailDialog
			currentEmail="ada@example.com"
			onSendCode={async () => ({ error: null })}
			onConfirm={onConfirm}
			onChanged={onChanged}
		/>,
	);
	await user.click(screen.getByRole("button", { name: "Change" }));
	await user.type(await screen.findByRole("textbox"), `${email}{Enter}`);
	const enterCode = async (code: string) =>
		user.type(
			await screen.findByRole("textbox", { name: "Code" }),
			`${code}{Enter}`,
		);
	return { user, enterCode, onConfirm, onChanged };
}

describe("ChangeEmailDialog", () => {
	it("should refuse the address when the account already has it", async () => {
		const expectedResult = "This is already your email address.";

		await sendTo("ADA@example.com");
		const result = screen.getByRole("alert");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should report the new address when the code is right", async () => {
		const expectedResult = [["ada.new@example.com"]];

		const { enterCode, onChanged } = await sendTo("ada.new@example.com");
		await enterCode("123 456");
		await waitFor(() => {
			if (screen.queryByRole("alertdialog")) throw new Error("still open");
		});
		const result = onChanged.mock.calls.map(([email]) => [email.value]);

		expect(result).toEqual(expectedResult);
	});

	it("should confirm the address of the first step when the code has a space", async () => {
		const expectedResult = ["ada.new@example.com", "123456"];

		const { enterCode, onConfirm } = await sendTo("ada.new@example.com");
		await enterCode("123 456");
		const [[email, code]] = onConfirm.mock.calls;
		const result = [email.value, code];

		expect(result).toEqual(expectedResult);
	});

	it("should send no request when the code is too short", async () => {
		const expectedResult = 0;

		const { enterCode, onConfirm } = await sendTo("ada.new@example.com");
		await enterCode("12345");
		const result = onConfirm.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should unmark the code field when the next request throws", async () => {
		const expectedResult = "false";

		const { enterCode } = await sendTo("ada.new@example.com", async () => {
			throw new Error("offline");
		});
		await enterCode("12345");
		await enterCode("6");
		await screen.findByText(FALLBACK_AUTH_ERROR);
		const result = screen.getByRole("textbox", { name: "Code" });

		expect(result).toHaveAttribute("aria-invalid", expectedResult);
	});

	it("should leave the code field unmarked when the service fails", async () => {
		const expectedResult = "false";

		const { enterCode } = await sendTo("ada.new@example.com", async () => ({
			error: new FailedAuthRequest("Auth service unavailable"),
		}));
		await enterCode("123456");
		await screen.findByText("Auth service unavailable");
		const result = screen.getByRole("textbox", { name: "Code" });

		expect(result).toHaveAttribute("aria-invalid", expectedResult);
	});

	it("should report no change when the code is refused", async () => {
		const expectedResult = 0;

		const { enterCode, onChanged } = await sendTo(
			"ada.new@example.com",
			async () => ({ error: new InvalidSignInCode() }),
		);
		await enterCode("123456");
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

	it("should leave the code field unmarked when the user corrected the address", async () => {
		const expectedResult = "false";

		const { user } = await sendTo("ada");
		await user.type(
			screen.getByRole("textbox", { name: "New email" }),
			"@example.org{Enter}",
		);
		const result = await screen.findByRole("textbox", { name: "Code" });

		expect(result).toHaveAttribute("aria-invalid", expectedResult);
	});

	it("should show an unmarked field when the dialog opens again", async () => {
		const expectedResult = "false";

		const { user } = await sendTo("ada");
		await user.click(screen.getByRole("button", { name: "Cancel" }));
		await user.click(await screen.findByRole("button", { name: "Change" }));
		const result = await screen.findByRole("textbox", { name: "New email" });

		expect(result).toHaveAttribute("aria-invalid", expectedResult);
	});

	it("should stay open when the user presses Escape during the request", async () => {
		const expectedResult = "123456";

		const { user, enterCode } = await sendTo(
			"ada.new@example.com",
			() => new Promise(() => {}),
		);
		await enterCode("123456");
		await user.keyboard("{Escape}");
		const result = screen.getByRole("textbox", { name: "Code" });

		expect(result).toHaveValue(expectedResult);
	});
});
