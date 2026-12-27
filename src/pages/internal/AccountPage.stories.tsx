import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { AccountLayout } from "../../components/account/AccountLayout";
import { ApiKeyGatewayProvider } from "../../contexts/ApiKeyGatewayContext";
import { AuthProvider } from "../../contexts/AuthContext";
import { PROFILE_PATH } from "../../lib/account/paths";
import type { AuthGateway } from "../../lib/auth/gateway";
import { failSlowly } from "../../test/failSlowly";
import { inMemoryApiKeys } from "../../test/fixtures/apiKeys/in-memory";
import { alwaysAuthenticatedAuth } from "../../test/fixtures/auth/always-authenticated";
import AccountPage from "./AccountPage";

const signedIn = alwaysAuthenticatedAuth();
const apiKeys = inMemoryApiKeys();
const withoutEmail: AuthGateway = {
	...signedIn,
	getCurrentUser: async () => ({ id: "user-1", email: null }),
};
const lookingUp: AuthGateway = {
	...signedIn,
	getCurrentUser: () => new Promise(() => {}),
};

/**
 * The account page of a signed-in user: the email of the account and the two ways to sign
 * out. Each story injects an auth gateway through the `gateway` parameter.
 */
const meta: Meta<typeof AccountPage> = {
	title: "Pages/AccountPage",
	component: AccountPage,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen", gateway: signedIn },
	decorators: [
		(Story, { parameters }) => (
			<AuthProvider gateway={parameters.gateway as AuthGateway}>
				<ApiKeyGatewayProvider gateway={apiKeys}>
					<MemoryRouter initialEntries={[PROFILE_PATH]}>
						<Routes>
							<Route element={<AccountLayout />}>
								<Route path={PROFILE_PATH} element={<Story />} />
							</Route>
						</Routes>
					</MemoryRouter>
				</ApiKeyGatewayProvider>
			</AuthProvider>
		),
	],
};

export default meta;
type Story = StoryObj<typeof AccountPage>;

/** The profile of a signed-in user. */
export const Default: Story = {};

/** The title is in the brand font, as the other page titles are. */
export const TitleInBrandFont: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "Playfair Display Variable";

		const title = await within(canvasElement).findByRole("heading", {
			level: 1,
		});
		const result = getComputedStyle(title)
			.fontFamily.split(",")[0]
			.replaceAll('"', "");

		await expect(result).toBe(expectedResult);
	},
};

/** The profile at a phone width. */
export const Mobile: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** An account without an email shows no email section. */
export const NoEmail: Story = { parameters: { gateway: withoutEmail } };

/** During the first lookup of the user, the page shows its title alone. */
export const LookingUpUser: Story = { parameters: { gateway: lookingUp } };

const failingSignOut = fn(() => failSlowly());
const failing: AuthGateway = {
	...signedIn,
	signOut: failingSignOut,
	signOutEverywhere: failingSignOut,
};

/** Presses the button `name` and returns it once its request failed. */
const failToSignOut = async (canvasElement: HTMLElement, name: string) => {
	failingSignOut.mockClear();
	const button = await within(canvasElement).findByRole("button", { name });
	await userEvent.click(button);
	await failingSignOut.mock.results[0].value.catch(() => {});
	await waitFor(() => {
		if (button.getAttribute("aria-disabled") === "true") {
			throw new Error("still off");
		}
	});
	return button;
};

/** The sign-out fails, and its button still has the focus. */
export const KeepsFocusAfterFailedSignOut: Story = {
	parameters: { gateway: failing },
	play: async ({ canvasElement }) => {
		const result = await failToSignOut(canvasElement, "Sign out");

		await expect(result).toHaveFocus();
	},
};

/** The sign-out on all devices fails, and its button still has the focus. */
export const KeepsFocusAfterFailedSignOutEverywhere: Story = {
	parameters: { gateway: failing },
	play: async ({ canvasElement }) => {
		const result = await failToSignOut(
			canvasElement,
			"Sign out on all devices",
		);

		await expect(result).toHaveFocus();
	},
};
