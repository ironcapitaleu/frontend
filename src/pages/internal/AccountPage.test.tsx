import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import App from "../../App";
import { AccountLayout } from "../../components/account/AccountLayout";
import { Toaster, toast } from "../../components/ui/sonner";
import { PageTravelContext } from "../../contexts/PageTravelContext";
import { loadEveryPage } from "../../lib/pages/pageOnDemand";
import { alwaysAuthenticatedAuth } from "../../test/fixtures/auth/always-authenticated";
import { alwaysFailingAuth } from "../../test/fixtures/auth/always-failing";
import { signedInUntilSignOutAuth } from "../../test/fixtures/auth/signed-in-until-sign-out";
import { fakeUser } from "../../test/fixtures/auth/user";
import { alwaysTravelingPage } from "../../test/fixtures/travel/always-traveling";
import { act, render, screen, within } from "../../test/render";
import AccountPage from "./AccountPage";

const SIGN_IN_TITLE = "Sign in or create an account";

// The app loads the code of a page when it opens. The tests read the page at once.
beforeAll(loadEveryPage);

describe("AccountPage", () => {
	// Sonner shows the toasts of an earlier test again in the next toaster.
	afterEach(() => {
		act(() => toast.dismiss());
	});

	it.each(["/account", "/account/profile"])(
		"should show the email when a signed-in user opens %s",
		async (path) => {
			render(<App />, {
				gateway: alwaysAuthenticatedAuth(),
				initialEntries: [path],
			});

			const expectedResult = fakeUser.email;

			await screen.findByRole("heading", { name: "Email" });
			const result = within(screen.getByRole("main")).getByText(
				/@arkadic\.test/,
			);

			expect(result).toHaveTextContent(expectedResult as string);
		},
	);

	it("should show no email section when the account has no email", async () => {
		render(<App />, {
			gateway: {
				...alwaysAuthenticatedAuth(),
				getCurrentUser: async () => ({ ...fakeUser, email: null }),
			},
			initialEntries: ["/account/profile"],
		});

		const expectedResult = null;

		await screen.findByRole("heading", { name: "Sessions" });
		const result = screen.queryByRole("heading", { name: "Email" });

		expect(result).toBe(expectedResult);
	});

	it("should go to the sign-in page when the visitor is signed out", async () => {
		render(<App />, { initialEntries: ["/account/profile"] });

		const expectedResult = SIGN_IN_TITLE;

		const result = await screen.findByRole("heading", { name: SIGN_IN_TITLE });

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should stay on the page when the first lookup of the user runs", () => {
		render(<App />, {
			gateway: {
				...alwaysAuthenticatedAuth(),
				getCurrentUser: () => new Promise(() => {}),
			},
			initialEntries: ["/account/profile"],
		});

		const expectedResult = "Account";

		const result = screen.getByRole("heading", { level: 1 });

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should not redirect when the user signs out during the travel to the home page", async () => {
		render(
			<PageTravelContext.Provider value={alwaysTravelingPage()}>
				<Routes>
					<Route element={<AccountLayout />}>
						<Route path="/" element={<AccountPage />} />
					</Route>
					<Route path="/login" element={<h1>Login destination</h1>} />
				</Routes>
			</PageTravelContext.Provider>,
			{ gateway: signedInUntilSignOutAuth() },
		);

		const expectedResult = "Account";

		await userEvent
			.setup()
			.click(await screen.findByRole("button", { name: "Sign out" }));
		const result = screen.getByRole("heading", { level: 1 });

		expect(result).toHaveTextContent(expectedResult);
	});

	it.each([
		["Sign out", "signOutEverywhere"],
		["Sign out on all devices", "signOut"],
	])(
		"should go to the sign-in page when the user clicks %s",
		async (name, other) => {
			render(<App />, {
				// The other way to sign out fails, so only the right button gets there.
				gateway: {
					...signedInUntilSignOutAuth(),
					[other]: alwaysFailingAuth().signOut,
				},
				initialEntries: ["/account/profile"],
			});
			const user = userEvent.setup();

			const expectedResult = SIGN_IN_TITLE;

			await screen.findByRole("heading", { name: "Sessions" });
			await user.click(
				within(screen.getByRole("main")).getByRole("button", { name }),
			);
			const result = await screen.findByRole("heading", {
				name: SIGN_IN_TITLE,
			});

			expect(result).toHaveTextContent(expectedResult);
		},
	);

	it.each([
		[
			"works",
			alwaysAuthenticatedAuth(),
			"You are signed out. Your other devices follow soon.",
		],
		[
			"fails",
			{ ...alwaysFailingAuth(), getCurrentUser: async () => fakeUser },
			"Your other devices can still be signed in. Try again. If you are signed out here, sign in first.",
		],
	])(
		"should report the outcome when the sign-out on all devices %s",
		async (_outcome, gateway, expectedResult) => {
			render(
				<>
					<Routes>
						<Route element={<AccountLayout />}>
							<Route path="/" element={<AccountPage />} />
						</Route>
					</Routes>
					<Toaster />
				</>,
				{ gateway },
			);
			const user = userEvent.setup();

			await user.click(
				await screen.findByRole("button", { name: "Sign out on all devices" }),
			);
			const result = await screen.findByText(expectedResult);

			expect(result).toBeInTheDocument();
		},
	);

	it("should open the profile when the user picks Profile in the account menu", async () => {
		render(<App />, {
			gateway: alwaysAuthenticatedAuth(),
			initialEntries: ["/about"],
		});
		const user = userEvent.setup();

		const expectedResult = "Account";

		await user.click(await screen.findByRole("button", { name: "Account" }));
		await user.click(await screen.findByRole("menuitem", { name: "Profile" }));
		const result = await screen.findByRole("heading", { name: "Account" });

		expect(result).toHaveTextContent(expectedResult);
	});
});
