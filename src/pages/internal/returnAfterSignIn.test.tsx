import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import { AccountLayout } from "../../components/account/AccountLayout";
import Header from "../../components/Header";
import {
	type PageTravel,
	PageTravelContext,
} from "../../contexts/PageTravelContext";
import { storeReturnPath } from "../../lib/auth/returnPath";
import {
	readPendingSave,
	storePendingSave,
} from "../../lib/savedItems/pendingSave";
import { alwaysAuthenticatedAuth } from "../../test/fixtures/auth/always-authenticated";
import { alwaysUnauthenticatedAuth } from "../../test/fixtures/auth/always-unauthenticated";
import { signedOutUntilSignInAuth } from "../../test/fixtures/auth/signed-out-until-sign-in";
import { fakeScreenSettings } from "../../test/fixtures/savedItems/settings";
import { alwaysTravelingPage } from "../../test/fixtures/travel/always-traveling";
import { alwaysStillPage } from "../../test/fixtures/travel/always-still";
import { act, cleanup, render, screen, within } from "../../test/render";
import AccountPage from "./AccountPage";
import AuthConfirmPage from "./AuthConfirmPage";
import LoginPage from "./LoginPage";

const nike = { cik: "0000320187", name: "NIKE, Inc." };

type User = ReturnType<typeof userEvent.setup>;

/** The pages of a sign-in, and a public page with the header. */
function SignInRoutes() {
	return (
		<Routes>
			<Route element={<AccountLayout />}>
				<Route path="/account/profile" element={<AccountPage />} />
			</Route>
			<Route path="/login" element={<LoginPage />} />
			<Route path="/auth/confirm" element={<AuthConfirmPage />} />
			<Route
				path="/sitemap"
				element={
					<>
						<Header />
						<h1>Sitemap</h1>
					</>
				}
			/>
		</Routes>
	);
}

async function askForCode(user: User) {
	await user.click(await screen.findByLabelText("Email"));
	await user.paste("you@example.com");
	await user.click(screen.getByRole("button", { name: "Continue with email" }));
	await screen.findByRole("heading", { name: "Check your email" });
}

async function signInWithCode(user: User) {
	await askForCode(user);
	await user.click(screen.getByLabelText("Code"));
	await user.paste("123456");
	await user.click(screen.getByRole("button", { name: "Sign in" }));
}

const pageTitle = (name: string) => screen.findByRole("heading", { name });

afterEach(() => localStorage.clear());

describe("The return after a sign-in", () => {
	it("should lead back to the account page when a signed-out visitor opened it and enters the code", async () => {
		render(<SignInRoutes />, {
			gateway: signedOutUntilSignInAuth(),
			initialEntries: ["/account/profile"],
		});

		const expectedResult = "Account";

		await signInWithCode(userEvent.setup());
		const result = await pageTitle("Account");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should lead back to the page of the header link when the visitor enters the code", async () => {
		render(<SignInRoutes />, {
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

	it("should lead back to the page of the header link when an older path is stored", async () => {
		storeReturnPath(localStorage, "/account/profile", Date.now());
		render(<SignInRoutes />, {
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

	it("should lead back to the page when the visitor follows the link of the mobile menu", async () => {
		render(<SignInRoutes />, {
			gateway: signedOutUntilSignInAuth(),
			initialEntries: ["/sitemap"],
		});
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Open menu" }));
		const menu = screen.getByRole("navigation", { name: "Mobile navigation" });

		const expectedResult = "Sitemap";

		await user.click(
			await within(menu).findByRole("link", { name: "Sign in" }),
		);
		await signInWithCode(user);
		const result = await pageTitle("Sitemap");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should not leave for the stored page when the sign-in finishes during the travel to the home page", async () => {
		storeReturnPath(localStorage, "/account/profile", Date.now());

		const expectedResult = null;

		render(
			<PageTravelContext.Provider value={alwaysTravelingPage()}>
				<SignInRoutes />
			</PageTravelContext.Provider>,
			{ gateway: alwaysAuthenticatedAuth(), initialEntries: ["/login"] },
		);
		await act(async () => {});
		const result = screen.queryByRole("heading", { name: "Account" });

		expect(result).toBe(expectedResult);
	});

	it("should lead back to the page when the travel to the sign-in page ends", async () => {
		storeReturnPath(localStorage, "/account/profile", Date.now());
		const stage = (travel: PageTravel) => (
			<PageTravelContext.Provider value={travel}>
				<SignInRoutes />
			</PageTravelContext.Provider>
		);
		const { rerender } = render(stage(alwaysTravelingPage()), {
			gateway: alwaysAuthenticatedAuth(),
			initialEntries: ["/login"],
		});
		await act(async () => {});

		const expectedResult = "Account";

		rerender(stage(alwaysStillPage()));
		const result = await pageTitle("Account");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should lead back to the page when the visitor opens the link of the mail in a new tab", async () => {
		render(<SignInRoutes />, {
			gateway: alwaysUnauthenticatedAuth(),
			initialEntries: ["/account/profile"],
		});
		const user = userEvent.setup();
		await askForCode(user);
		cleanup();
		render(<SignInRoutes />, {
			gateway: signedOutUntilSignInAuth(),
			initialEntries: ["/auth/confirm?token_hash=abc123"],
		});

		const expectedResult = "Account";

		await user.click(await screen.findByRole("button", { name: "Sign in" }));
		const result = await pageTitle("Account");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should lead back to the page when the first tab removes the stored path before the visitor confirms the link of the mail", async () => {
		render(<SignInRoutes />, {
			gateway: alwaysUnauthenticatedAuth(),
			initialEntries: ["/account/profile"],
		});
		const user = userEvent.setup();
		await askForCode(user);
		cleanup();
		render(<SignInRoutes />, {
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
		render(<SignInRoutes />, {
			gateway: alwaysUnauthenticatedAuth(),
			initialEntries: ["/account/profile"],
		});
		const user = userEvent.setup();
		await user.click(
			await screen.findByRole("button", { name: "Continue with Google" }),
		);
		cleanup();
		render(<SignInRoutes />, {
			gateway: alwaysAuthenticatedAuth(),
			initialEntries: ["/login"],
		});

		const expectedResult = "Account";

		const result = await pageTitle("Account");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should show the signed-in state when a visitor opens the sign-in page directly after a return", async () => {
		render(<SignInRoutes />, {
			gateway: signedOutUntilSignInAuth(),
			initialEntries: ["/account/profile"],
		});
		await signInWithCode(userEvent.setup());
		await pageTitle("Account");
		cleanup();
		render(<SignInRoutes />, {
			gateway: alwaysAuthenticatedAuth(),
			initialEntries: ["/login"],
		});

		const expectedResult = "You are signed in";

		const result = await pageTitle("You are signed in");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should drop an older pending save when the visitor signs in from the header", async () => {
		storePendingSave(localStorage, nike, Date.now());
		render(<SignInRoutes />, { initialEntries: ["/sitemap"] });
		const user = userEvent.setup();

		const expectedResult = null;

		const [link] = await screen.findAllByRole("link", { name: "Sign in" });
		await user.click(link);
		await askForCode(user);
		const result = readPendingSave(localStorage, Date.now());

		expect(result).toBe(expectedResult);
	});

	it("should keep the company of another tab when this tab returns with a screen", async () => {
		storePendingSave(localStorage, nike, Date.now());
		const saving = { screen: fakeScreenSettings };
		render(<SignInRoutes />, {
			gateway: alwaysAuthenticatedAuth(),
			initialEntries: [
				{ pathname: "/login", state: { returnPath: "/sitemap", saving } },
			],
		});
		await pageTitle("Sitemap");

		const expectedResult = nike;

		const result = readPendingSave(localStorage, Date.now());

		expect(result).toEqual(expectedResult);
	});

	it("should keep the pending save when the visitor tries again after a provider", async () => {
		storePendingSave(localStorage, nike, Date.now());
		render(<SignInRoutes />, { initialEntries: ["/login"] });

		const expectedResult = nike;

		await askForCode(userEvent.setup());
		const result = readPendingSave(localStorage, Date.now());

		expect(result).toEqual(expectedResult);
	});
});
