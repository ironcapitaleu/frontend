import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Route, Routes } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import {
	readPendingSave,
	storePendingSave,
} from "../../lib/savedItems/pendingSave";
import type { ScreenSettings } from "../../lib/savedItems/screenSettings";
import LoginPage from "../../pages/internal/LoginPage";
import { alwaysAuthenticatedAuth } from "../../test/fixtures/auth/always-authenticated";
import { signedOutUntilSignInAuth } from "../../test/fixtures/auth/signed-out-until-sign-in";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { fakeScreenSettings } from "../../test/fixtures/savedItems/settings";
import { render, screen, waitFor } from "../../test/render";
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

/** Sets the filters, presses "Save screen", and goes to the sign-in page. */
async function leaveForSignIn() {
	const savedItems = inMemorySavedItems();
	const user = userEvent.setup();
	render(
		<Routes>
			<Route path="/screener" element={<ScreenerPage gateway={savedItems} />} />
			<Route path="/login" element={<LoginPage />} />
		</Routes>,
		{ gateway: signedOutUntilSignInAuth(), initialEntries: ["/screener"] },
	);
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

		await user.click(await screen.findByLabelText("Email"));
		await user.paste("you@example.com");
		await user.click(
			screen.getByRole("button", { name: "Continue with email" }),
		);
		await user.click(await screen.findByLabelText("Code"));
		await user.paste("123456");
		await user.click(screen.getByRole("button", { name: "Sign in" }));
		await user.type(
			await screen.findByRole("textbox", { name: "Name" }),
			"Profitable{Enter}",
		);
		await waitFor(() => {
			if (screen.queryByRole("alertdialog")) throw new Error("still open");
		});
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

	it("should drop the pending save when the dialog opened for it", async () => {
		storePendingSave(localStorage, { screen: fakeScreenSettings }, Date.now());
		render(<ScreenerPage gateway={inMemorySavedItems()} />, {
			gateway: alwaysAuthenticatedAuth(),
		});
		await screen.findByRole("textbox", { name: "Name" });

		const expectedResult = null;

		const result = readPendingSave(localStorage, Date.now());

		expect(result).toBe(expectedResult);
	});

	it("should keep the pending save when it names a company", async () => {
		const nike = { cik: "0000320187", name: "NIKE, Inc." };
		storePendingSave(localStorage, nike, Date.now());
		render(<ScreenerPage gateway={inMemorySavedItems()} />, {
			gateway: alwaysAuthenticatedAuth(),
		});
		await waitFor(() => {
			const button = screen.getByRole("button", { name: "Save screen" });
			if (button.hasAttribute("disabled")) throw new Error("still loading");
		});

		const expectedResult = nike;

		const result = readPendingSave(localStorage, Date.now());

		expect(result).toEqual(expectedResult);
	});
});
