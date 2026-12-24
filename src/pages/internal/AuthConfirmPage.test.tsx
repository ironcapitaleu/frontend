import userEvent from "@testing-library/user-event";
import { Link, Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";

import {
	type PageTravel,
	PageTravelContext,
} from "../../contexts/PageTravelContext";
import type { AuthOutcome } from "../../lib/auth/gateway";
import { alwaysAuthenticatedAuth } from "../../test/fixtures/auth/always-authenticated";
import { alwaysTravelingPage } from "../../test/fixtures/travel/always-traveling";
import { act, render, screen } from "../../test/render";
import AuthConfirmPage from "./AuthConfirmPage";

const LINK = "/auth/confirm?token_hash=abc123&type=email";

const stage = (travel: PageTravel) => (
	<PageTravelContext.Provider value={travel}>
		<Routes>
			<Route path="/auth/confirm" element={<AuthConfirmPage />} />
			<Route path="/login" element={<p>Login destination</p>} />
		</Routes>
	</PageTravelContext.Provider>
);

const renderDuring = (travel: PageTravel) =>
	render(stage(travel), {
		gateway: alwaysAuthenticatedAuth(),
		initialEntries: [LINK],
	});

describe("AuthConfirmPage", () => {
	it("should show no error when the visitor has not clicked the button", () => {
		render(<AuthConfirmPage />, { initialEntries: [LINK] });

		const expectedResult = null;

		const result = screen.queryByRole("alert");

		expect(result).toBe(expectedResult);
	});

	it("should show the Supabase error when the link is wrong or expired", async () => {
		render(<AuthConfirmPage />, { initialEntries: [LINK] });
		const user = userEvent.setup();

		const expectedResult = "Email link is invalid or has expired";

		await user.click(screen.getByRole("button", { name: "Sign in" }));
		const result = await screen.findByRole("alert");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should go to the sign-in page when the link is accepted", async () => {
		render(
			<Routes>
				<Route path="/auth/confirm" element={<AuthConfirmPage />} />
				<Route path="/login" element={<p>Login destination</p>} />
			</Routes>,
			{ gateway: alwaysAuthenticatedAuth(), initialEntries: [LINK] },
		);
		const user = userEvent.setup();

		const expectedResult = "Login destination";

		await user.click(screen.getByRole("button", { name: "Sign in" }));
		const result = await screen.findByText("Login destination");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should leave the visitor on the next page when the answer arrives after they left", async () => {
		let answer = (_: AuthOutcome) => {};
		render(
			<Routes>
				<Route path="/auth/confirm" element={<AuthConfirmPage />} />
				<Route path="/login" element={<Link to="/next">Leave</Link>} />
				<Route path="/next" element={<h1>Next page</h1>} />
			</Routes>,
			{
				gateway: {
					...alwaysAuthenticatedAuth(),
					verifySignInLink: () =>
						new Promise((resolve) => {
							answer = resolve;
						}),
				},
				initialEntries: [LINK],
			},
		);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Sign in" }));
		await user.click(screen.getByRole("link", { name: "sign-in page" }));
		await user.click(screen.getByRole("link", { name: "Leave" }));

		const expectedResult = "Next page";

		await act(async () => answer({ error: null }));
		const result = screen.queryByRole("heading");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should stay on the page when the link is accepted during a travel", async () => {
		renderDuring(alwaysTravelingPage());

		const expectedResult = "Sign in on this device";

		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "Sign in" }));
		const result = screen.getByRole("heading");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should go to the sign-in page when the travel ends after the answer", async () => {
		const { rerender } = renderDuring(alwaysTravelingPage());
		await userEvent
			.setup()
			.click(screen.getByRole("button", { name: "Sign in" }));

		const expectedResult = "Login destination";

		rerender(stage({ isTraveling: false, whenStill: async () => {} }));
		const result = await screen.findByText("Login destination");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should disable the button when the link has no token hash", () => {
		render(<AuthConfirmPage />, { initialEntries: ["/auth/confirm"] });

		const expectedResult = true;

		const result = screen
			.getByRole("button", { name: "Sign in" })
			.hasAttribute("disabled");

		expect(result).toBe(expectedResult);
	});
});
