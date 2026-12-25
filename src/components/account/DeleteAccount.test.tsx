import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { alwaysDeletingAccount } from "../../test/fixtures/account/always-deleting";
import { alwaysFailingAccount } from "../../test/fixtures/account/always-failing";
import { render, screen, waitFor } from "../../test/render";
import { DeleteAccount } from "./DeleteAccount";

const EMAIL = "ada@example.com";

/** Renders the card with `gateway`, opens the dialog, and types `phrase` and Enter. */
async function confirmWith(phrase: string, gateway = alwaysDeletingAccount()) {
	const user = userEvent.setup();
	const deleteAccount = vi.fn(gateway.deleteAccount);
	const onDeleted = vi.fn();
	render(
		<DeleteAccount
			email={EMAIL}
			gateway={{ deleteAccount }}
			onDeleted={onDeleted}
		/>,
	);
	await user.click(screen.getByRole("button", { name: "Delete account" }));
	await user.type(await screen.findByRole("textbox"), `${phrase}{Enter}`);
	return { user, deleteAccount, onDeleted };
}

describe("DeleteAccount", () => {
	it("should report the deletion when the user typed the email", async () => {
		const expectedResult = 1;

		const { onDeleted } = await confirmWith(" ADA@example.com ");
		await waitFor(() => {
			if (screen.queryByRole("alertdialog")) throw new Error("still open");
		});
		const result = onDeleted.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should send no request when the typed email is another one", async () => {
		const expectedResult = 0;

		const { deleteAccount } = await confirmWith("ada@example.co");
		const result = deleteAccount.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should not report a deletion when the request fails", async () => {
		const expectedResult = 0;

		const { onDeleted } = await confirmWith(EMAIL, alwaysFailingAccount());
		await screen.findByRole("alert");
		const result = onDeleted.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should send the request again when the user tries again", async () => {
		const expectedResult = 2;

		const failing = alwaysFailingAccount();
		const { user, deleteAccount } = await confirmWith(EMAIL, failing);
		await screen.findByRole("alert");
		await user.click(screen.getByRole("button", { name: "Try again" }));
		const result = deleteAccount.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should keep the dialog as it is when the user presses Escape during the request", async () => {
		const expectedResult = EMAIL;

		const { user } = await confirmWith(EMAIL, {
			deleteAccount: () => new Promise(() => {}),
		});
		await user.keyboard("{Escape}");
		const result = screen.getByRole("textbox") as HTMLInputElement;

		expect(result.value).toBe(expectedResult);
	});

	it("should empty the field when the dialog closes", async () => {
		const expectedResult = "";

		const { user } = await confirmWith("ada@example.co");
		await user.click(screen.getByRole("button", { name: "Keep account" }));
		await user.click(
			await screen.findByRole("button", { name: "Delete account" }),
		);
		const result = (await screen.findByRole("textbox")) as HTMLInputElement;

		expect(result.value).toBe(expectedResult);
	});

	it("should hide the old failure when the dialog opens again", async () => {
		const expectedResult = null;

		const { user } = await confirmWith(EMAIL, alwaysFailingAccount());
		await screen.findByRole("alert");
		await user.click(screen.getByRole("button", { name: "Keep account" }));
		await user.click(
			await screen.findByRole("button", { name: "Delete account" }),
		);
		await screen.findByRole("textbox");
		const result = screen.queryByRole("alert");

		expect(result).toBe(expectedResult);
	});
});
