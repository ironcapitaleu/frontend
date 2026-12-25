import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import {
	readPendingSave,
	storePendingSave,
} from "../../lib/savedItems/pendingSave";
import LoginPage from "../../pages/internal/LoginPage";
import { alwaysAuthenticatedAuth } from "../../test/fixtures/auth/always-authenticated";
import { signedOutUntilSignInAuth } from "../../test/fixtures/auth/signed-out-until-sign-in";
import { alwaysFailingSavedItems } from "../../test/fixtures/savedItems/always-failing";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { render, screen, waitFor } from "../../test/render";
import { Toaster } from "../ui/sonner";
import { SaveCompany } from "./SaveCompany";

const nike = { cik: "0000320187", name: "NIKE, Inc." };

/** Finds the "Save" button when the user lookup is done. */
const findReadyButton = () =>
	waitFor(() => {
		const button = screen.getByRole("button", { name: "Save NIKE, Inc." });
		if (button.ariaDisabled === "true") throw new Error("still loading");
		return button;
	});

/** Opens the page of NIKE, presses "Save", and goes to the sign-in page. */
async function leaveForSignIn() {
	const savedItems = inMemorySavedItems();
	const user = userEvent.setup();
	render(
		<Routes>
			<Route
				path="/companies/NKE"
				element={<SaveCompany gateway={savedItems} company={nike} />}
			/>
			<Route path="/login" element={<LoginPage />} />
		</Routes>,
		{
			gateway: signedOutUntilSignInAuth(),
			initialEntries: ["/companies/NKE"],
		},
	);
	await user.click(await findReadyButton());
	await user.click(
		await screen.findByRole("link", { name: "Sign in or create an account" }),
	);
	return user;
}

afterEach(() => localStorage.clear());

describe("SaveCompany", () => {
	it("should save the company when the visitor signs in and comes back", async () => {
		const user = await leaveForSignIn();

		const expectedResult = "Saved";

		await user.click(await screen.findByLabelText("Email"));
		await user.paste("you@example.com");
		await user.click(
			screen.getByRole("button", { name: "Continue with email" }),
		);
		await user.click(await screen.findByLabelText("Code"));
		await user.paste("123456");
		await user.click(screen.getByRole("button", { name: "Sign in" }));
		const result = await screen.findByRole("button", { name: /^Saved/ });

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should name the company on the sign-in page when the visitor asked for a save", async () => {
		await leaveForSignIn();

		const expectedResult =
			"Then we save NIKE, Inc. and bring you back to its page.";

		const result = await screen.findByText(/^Then we save/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should keep no pending save when the visitor only opens the sign-in page", async () => {
		await leaveForSignIn();
		await screen.findByLabelText("Email");

		const expectedResult = null;

		const result = readPendingSave(localStorage, Date.now());

		expect(result).toBe(expectedResult);
	});

	it("should drop the pending save when the save after the sign-in fails", async () => {
		storePendingSave(localStorage, nike, Date.now());
		render(
			<>
				<SaveCompany gateway={alwaysFailingSavedItems()} company={nike} />
				<Toaster />
			</>,
			{ gateway: alwaysAuthenticatedAuth() },
		);
		// The button is ready before the save runs, so the wait is for its failure.
		await screen.findByText("NIKE, Inc. was not saved.");

		const expectedResult = null;

		const result = readPendingSave(localStorage, Date.now());

		expect(result).toBe(expectedResult);
	});

	it("should save nothing when the pending save names another company", async () => {
		const savedItems = inMemorySavedItems();
		storePendingSave(
			localStorage,
			{ cik: "0000320193", name: "Apple Inc." },
			Date.now(),
		);
		render(<SaveCompany gateway={savedItems} company={nike} />, {
			gateway: alwaysAuthenticatedAuth(),
		});
		await findReadyButton();

		const expectedResult: unknown[] = [];

		const result = await savedItems.listCompanies();

		expect(result).toEqual(expectedResult);
	});

	it("should drop the pending save when it saved the company", async () => {
		storePendingSave(localStorage, nike, Date.now());
		render(<SaveCompany gateway={inMemorySavedItems()} company={nike} />, {
			gateway: alwaysAuthenticatedAuth(),
		});
		await screen.findByRole("button", { name: "Saved. Remove NIKE, Inc." });

		const expectedResult = null;

		const result = readPendingSave(localStorage, Date.now());

		expect(result).toBe(expectedResult);
	});
});
