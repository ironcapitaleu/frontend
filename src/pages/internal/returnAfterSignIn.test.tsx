import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import App from "../../App";
import { alwaysAuthenticatedAuth } from "../../test/fixtures/auth/always-authenticated";
import { alwaysUnauthenticatedAuth } from "../../test/fixtures/auth/always-unauthenticated";
import { signedOutUntilSignInAuth } from "../../test/fixtures/auth/signed-out-until-sign-in";
import { cleanup, render, screen } from "../../test/render";

type User = ReturnType<typeof userEvent.setup>;

async function askForCode(user: User) {
	await user.type(await screen.findByLabelText("Email"), "you@example.com");
	await user.click(screen.getByRole("button", { name: "Continue with email" }));
	await screen.findByRole("heading", { name: "Check your email" });
}

async function signInWithCode(user: User) {
	await askForCode(user);
	await user.type(screen.getByLabelText("Code"), "123456");
	await user.click(screen.getByRole("button", { name: "Sign in" }));
}

const pageTitle = (name: string) => screen.findByRole("heading", { name });

afterEach(() => localStorage.clear());

describe("The return after a sign-in", () => {
	it("should lead back to the account page when a signed-out visitor opened it and enters the code", async () => {
		render(<App />, {
			gateway: signedOutUntilSignInAuth(),
			initialEntries: ["/account/profile"],
		});

		const expectedResult = "Account";

		await signInWithCode(userEvent.setup());
		const result = await pageTitle("Account");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should lead back to the page of the header link when the visitor enters the code", async () => {
		render(<App />, {
			gateway: signedOutUntilSignInAuth(),
			initialEntries: ["/sitemap"],
		});
		const user = userEvent.setup();

		const expectedResult = "Sitemap";

		const [link] = await screen.findAllByRole("link", { name: "Sign in" });
		await user.click(link);
		await signInWithCode(user);
		const result = await pageTitle("Sitemap");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should lead back to the page when the visitor opens the link of the mail in a new tab", async () => {
		render(<App />, {
			gateway: alwaysUnauthenticatedAuth(),
			initialEntries: ["/account/profile"],
		});
		const user = userEvent.setup();
		await askForCode(user);
		cleanup();
		render(<App />, {
			gateway: signedOutUntilSignInAuth(),
			initialEntries: ["/auth/confirm?token_hash=abc123"],
		});

		const expectedResult = "Account";

		await user.click(await screen.findByRole("button", { name: "Sign in" }));
		const result = await pageTitle("Account");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should lead back to the page when the first tab removes the stored path before the visitor confirms the link of the mail", async () => {
		render(<App />, {
			gateway: alwaysUnauthenticatedAuth(),
			initialEntries: ["/account/profile"],
		});
		const user = userEvent.setup();
		await askForCode(user);
		cleanup();
		render(<App />, {
			gateway: signedOutUntilSignInAuth(),
			initialEntries: ["/auth/confirm?token_hash=abc123"],
		});
		const confirmButton = await screen.findByRole("button", {
			name: "Sign in",
		});
		localStorage.clear();

		const expectedResult = "Account";

		await user.click(confirmButton);
		const result = await pageTitle("Account");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should lead back to the page when a provider returns the visitor to the sign-in page", async () => {
		render(<App />, {
			gateway: alwaysUnauthenticatedAuth(),
			initialEntries: ["/account/profile"],
		});
		const user = userEvent.setup();
		await user.click(
			await screen.findByRole("button", { name: "Continue with Google" }),
		);
		cleanup();
		render(<App />, {
			gateway: alwaysAuthenticatedAuth(),
			initialEntries: ["/login"],
		});

		const expectedResult = "Account";

		const result = await pageTitle("Account");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should show the signed-in state when a visitor opens the sign-in page directly after a return", async () => {
		render(<App />, {
			gateway: signedOutUntilSignInAuth(),
			initialEntries: ["/account/profile"],
		});
		await signInWithCode(userEvent.setup());
		await pageTitle("Account");
		cleanup();
		render(<App />, {
			gateway: alwaysAuthenticatedAuth(),
			initialEntries: ["/login"],
		});

		const expectedResult = "You are signed in";

		const result = await pageTitle("You are signed in");

		expect(result).toHaveTextContent(expectedResult);
	});
});
