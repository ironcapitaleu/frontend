import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it } from "vitest";

import App from "../../App";
import { loadEveryPage } from "../../lib/pages/pageOnDemand";
import { alwaysAuthenticatedAuth } from "../../test/fixtures/auth/always-authenticated";
import { render, screen } from "../../test/render";

const PATH = "/account/api-keys";

// The app loads the code of a page when it opens. The tests read the page at once.
beforeAll(loadEveryPage);

describe("ApiKeysPage", () => {
	it("should show the keys when the signed-in user opens the API keys tab", async () => {
		render(<App />, {
			gateway: alwaysAuthenticatedAuth(),
			initialEntries: ["/account/profile"],
		});

		const expectedResult = "Data export";

		await userEvent
			.setup()
			.click(await screen.findByRole("link", { name: "API keys" }));
		const result = await screen.findByText("Data export");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should keep the focus on the tab link when the user changes the tab", async () => {
		render(<App />, {
			gateway: alwaysAuthenticatedAuth(),
			initialEntries: ["/account/profile"],
		});
		const link = await screen.findByRole("link", { name: "API keys" });

		const expectedResult = link;

		await userEvent.setup().click(link);
		await screen.findByText("Data export");
		const result = document.activeElement;

		expect(result).toBe(expectedResult);
	});

	it("should go to the sign-in page when the visitor is signed out", async () => {
		render(<App />, { initialEntries: [PATH] });

		const expectedResult = "Sign in or create an account";

		const result = await screen.findByRole("heading", {
			name: "Sign in or create an account",
		});

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should lead to the profile without tabs when the site has no API keys", async () => {
		render(<App />, {
			gateway: alwaysAuthenticatedAuth(),
			apiKeyGateway: null,
			initialEntries: [PATH],
		});

		const expectedResult = { sessionsShown: true, tabsShown: false };

		const sessions = await screen.findByRole("heading", { name: "Sessions" });
		const result = {
			sessionsShown: sessions.isConnected,
			tabsShown:
				screen.queryByRole("navigation", { name: "Account sections" }) !== null,
		};

		expect(result).toEqual(expectedResult);
	});
});
