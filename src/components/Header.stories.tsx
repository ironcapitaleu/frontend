import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, userEvent, within } from "storybook/test";

import { AuthProvider } from "../contexts/AuthContext";
import { ThemeProvider } from "../contexts/ThemeContext";
import type { AuthGateway } from "../lib/auth/gateway";
import { alwaysAuthenticatedAuth } from "../test/fixtures/auth/always-authenticated";
import { alwaysUnauthenticatedAuth } from "../test/fixtures/auth/always-unauthenticated";
import Header from "./Header";

const signedOut = alwaysUnauthenticatedAuth();
const signedIn = alwaysAuthenticatedAuth();
const lookingUp: AuthGateway = {
	...signedOut,
	getCurrentUser: () => new Promise(() => {}),
};

/**
 * The site header: the brand mark, the tag "Alpha", the links, the theme picker, and the account.
 * Each story injects an auth gateway through the `gateway` parameter. The `hasAccounts` parameter
 * says whether the site has accounts.
 */
const meta: Meta<typeof Header> = {
	title: "Components/Header",
	component: Header,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen", gateway: signedOut, hasAccounts: true },
	decorators: [
		(Story, { parameters }) => (
			<ThemeProvider>
				<AuthProvider
					gateway={parameters.gateway as AuthGateway}
					hasAccounts={parameters.hasAccounts as boolean}
				>
					<MemoryRouter>
						<Story />
					</MemoryRouter>
				</AuthProvider>
			</ThemeProvider>
		),
	],
};

export default meta;
type Story = StoryObj<typeof Header>;

/** Signed out, the last link is "Sign in". */
export const SignedOut: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
};

/** If the site has no accounts, the last link is "Contact". */
export const WithoutAccounts: Story = {
	parameters: { hasAccounts: false },
	globals: { viewport: { value: "desktop", isRotated: false } },
};

/** During the first lookup of the user, the room of "Sign in" stays empty. */
export const LookingUpUser: Story = {
	parameters: { gateway: lookingUp },
	globals: { viewport: { value: "desktop", isRotated: false } },
};

/** Signed in, the account menu takes the place of "Sign in". */
export const SignedIn: Story = {
	parameters: { gateway: signedIn },
	globals: { viewport: { value: "desktop", isRotated: false } },
};

/** On a phone, the open menu shows the email, "Profile", and "Sign out" above the theme. */
export const SignedInMobileMenu: Story = {
	parameters: { gateway: signedIn },
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = {
			isOpen: true,
			account: "Signed in as investor@arkadic.test",
			profile: "/account/profile",
		};

		await userEvent.click(canvas.getByRole("button", { name: "Open menu" }));
		const account = await canvas.findByText(/^Signed in as/);
		const result = {
			isOpen: account.closest("[inert]") === null,
			account: account.textContent,
			profile: canvas
				.getByRole("link", { name: "Profile" })
				.getAttribute("href"),
		};

		await expect(result).toEqual(expectedResult);
	},
};
