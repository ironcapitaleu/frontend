import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import LoginPage from "../../pages/internal/LoginPage";
import { signedOutUntilSignInAuth } from "../../test/fixtures/auth/signed-out-until-sign-in";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { render, screen, waitFor } from "../../test/render";
import { SaveCompany } from "./SaveCompany";

const nike = { cik: "0000320187", name: "NIKE, Inc." };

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
	await waitFor(() => {
		const button = screen.getByRole("button", { name: "Save NIKE, Inc." });
		if (button.ariaDisabled === "true") throw new Error("still loading");
	});
	await user.click(screen.getByRole("button", { name: "Save NIKE, Inc." }));
	await user.click(
		await screen.findByRole("link", { name: "Sign in or create an account" }),
	);
	return { savedItems, user };
}

afterEach(() => localStorage.clear());

describe("SaveCompany", () => {
	it("should save the company when the visitor signs in and comes back", async () => {
		const { user } = await leaveForSignIn();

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

	it("should save nothing when the visitor only opens the sign-in page", async () => {
		const { savedItems } = await leaveForSignIn();

		const expectedResult: unknown[] = [];

		const result = await savedItems.listCompanies();

		expect(result).toEqual(expectedResult);
	});
});
