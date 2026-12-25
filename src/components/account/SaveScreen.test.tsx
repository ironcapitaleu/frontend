import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Route, Routes, useLocation } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import { readPendingSave } from "../../lib/savedItems/pendingSave";
import type { ScreenSettings } from "../../lib/savedItems/screenSettings";
import AuthConfirmPage from "../../pages/internal/AuthConfirmPage";
import LoginPage from "../../pages/internal/LoginPage";
import { alwaysAuthenticatedAuth } from "../../test/fixtures/auth/always-authenticated";
import { signedOutUntilSignInAuth } from "../../test/fixtures/auth/signed-out-until-sign-in";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { fakeScreenSettings } from "../../test/fixtures/savedItems/settings";
import { cleanup, render, screen, waitFor } from "../../test/render";
import { SaveScreen } from "./SaveScreen";

const cleared: ScreenSettings = {
	...fakeScreenSettings,
	filters: { search: "", ranges: {} },
};

/** A page that forgets its filters when it unmounts, as the screener does. */
function ScreenerPage({
	gateway,
}: {
	gateway: ReturnType<typeof inMemorySavedItems>;
}) {
	const [settings, setSettings] = useState(cleared);
	return (
		<>
			<button type="button" onClick={() => setSettings(fakeScreenSettings)}>
				Set filters
			</button>
			<SaveScreen
				gateway={gateway}
				settings={settings}
				onRestore={setSettings}
			/>
		</>
	);
}

/** Shows the router state of the page, which a reload keeps. */
function RouterState() {
	return (
		<output data-testid="router-state">
			{JSON.stringify(useLocation().state)}
		</output>
	);
}

type Entry = string | { pathname: string; state: unknown };

/** Opens the pages of a sign-in at `entry`. Returns the saved items of the screener. */
function renderPages(entry: Entry) {
	const savedItems = inMemorySavedItems();
	render(
		<>
			<Routes>
				<Route
					path="/screener"
					element={<ScreenerPage gateway={savedItems} />}
				/>
				<Route path="/login" element={<LoginPage />} />
				<Route path="/auth/confirm" element={<AuthConfirmPage />} />
			</Routes>
			<RouterState />
		</>,
		{
			gateway:
				typeof entry === "string"
					? signedOutUntilSignInAuth()
					: alwaysAuthenticatedAuth(),
			initialEntries: [entry],
		},
	);
	return savedItems;
}

type User = ReturnType<typeof userEvent.setup>;

async function askForCode(user: User) {
	await user.click(await screen.findByLabelText("Email"));
	await user.paste("you@example.com");
	await user.click(screen.getByRole("button", { name: "Continue with email" }));
	await screen.findByLabelText("Code");
}

async function enterCode(user: User) {
	await user.click(screen.getByLabelText("Code"));
	await user.paste("123456");
	await user.click(screen.getByRole("button", { name: "Sign in" }));
}

async function saveAs(user: User, name: string) {
	await user.type(
		await screen.findByRole("textbox", { name: "Name" }),
		`${name}{Enter}`,
	);
	await waitFor(() => {
		if (screen.queryByRole("alertdialog")) throw new Error("still open");
	});
}

/** Sets the filters, presses "Save screen", and goes to the sign-in page. */
async function leaveForSignIn() {
	const user = userEvent.setup();
	const savedItems = renderPages("/screener");
	await user.click(screen.getByRole("button", { name: "Set filters" }));
	await waitFor(() => {
		const button = screen.getByRole("button", { name: "Save screen" });
		if (button.hasAttribute("disabled")) throw new Error("still loading");
	});
	await user.click(screen.getByRole("button", { name: "Save screen" }));
	await user.click(
		await screen.findByRole("link", { name: "Sign in or create an account" }),
	);
	return { user, savedItems };
}

afterEach(() => localStorage.clear());

describe("SaveScreen", () => {
	it("should save the filters from before the sign-in when the visitor comes back and enters a name", async () => {
		const { user, savedItems } = await leaveForSignIn();

		const expectedResult = fakeScreenSettings;

		await askForCode(user);
		await enterCode(user);
		await saveAs(user, "Profitable");
		const result = (await savedItems.listScreens())[0]?.settings;

		expect(result).toEqual(expectedResult);
	});

	it("should say on the sign-in page that the visitor returns to the screen when the visitor asked for a save", async () => {
		await leaveForSignIn();

		const expectedResult =
			"Then we bring you back to your screen, and you can save it.";

		const result = await screen.findByText(/^Then we/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should save the filters when the first tab removes them before the visitor confirms the link of the mail", async () => {
		const { user } = await leaveForSignIn();
		await askForCode(user);
		cleanup();
		const savedItems = renderPages("/auth/confirm?token_hash=abc123");
		const confirmButton = await screen.findByRole("button", {
			name: "Sign in",
		});
		localStorage.clear();

		const expectedResult = fakeScreenSettings;

		await user.click(confirmButton);
		await saveAs(user, "Profitable");
		const result = (await savedItems.listScreens())[0]?.settings;

		expect(result).toEqual(expectedResult);
	});

	it("should store no screen when the visitor is back", async () => {
		const { user } = await leaveForSignIn();
		await askForCode(user);
		await enterCode(user);
		await screen.findByRole("textbox", { name: "Name" });

		const expectedResult = null;

		const result = readPendingSave(localStorage, Date.now());

		expect(result).toBe(expectedResult);
	});

	it("should drop the screen from the router state when the dialog opened for it", async () => {
		renderPages({
			pathname: "/screener",
			state: { saving: { screen: fakeScreenSettings } },
		});
		await screen.findByRole("textbox", { name: "Name" });

		const expectedResult = /^null$/;

		const result = screen.getByTestId("router-state");

		// The router can apply the new state after the dialog opens.
		await waitFor(() => expect(result).toHaveTextContent(expectedResult));
	});

	it("should show nothing when the site has no accounts", () => {
		const { container } = render(
			<SaveScreen
				gateway={inMemorySavedItems()}
				settings={cleared}
				onRestore={() => {}}
			/>,
			{ hasAccounts: false },
		);

		const expectedResult = "";

		const result = container.innerHTML;

		expect(result).toBe(expectedResult);
	});
});
