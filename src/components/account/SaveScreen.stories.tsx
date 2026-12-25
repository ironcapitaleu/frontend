import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { AuthProvider } from "@/contexts/AuthContext";
import type { AuthGateway } from "@/lib/auth/gateway";
import {
	PENDING_SAVE_KEY,
	storePendingSave,
} from "@/lib/savedItems/pendingSave";
import { alwaysAuthenticatedAuth } from "../../test/fixtures/auth/always-authenticated";
import { alwaysUnauthenticatedAuth } from "../../test/fixtures/auth/always-unauthenticated";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { fakeScreenSettings } from "../../test/fixtures/savedItems/settings";
import { SaveScreen } from "./SaveScreen";

const signedOut = alwaysUnauthenticatedAuth();
const lookingUpTheUser: AuthGateway = {
	...signedOut,
	getCurrentUser: () => new Promise(() => {}),
};

/**
 * The "Save screen" button for any visitor. Each story injects an auth gateway
 * through the `gateway` parameter. The settings are sample data.
 */
const meta: Meta<typeof SaveScreen> = {
	title: "Components/Account/SaveScreen",
	component: SaveScreen,
	tags: ["autodocs"],
	parameters: { gateway: signedOut },
	args: {
		gateway: inMemorySavedItems(),
		settings: fakeScreenSettings,
		onRestore: fn(),
	},
	beforeEach: () => () => localStorage.removeItem(PENDING_SAVE_KEY),
	decorators: [
		(Story, { parameters }) => (
			<AuthProvider gateway={parameters.gateway as AuthGateway}>
				<MemoryRouter>
					<Story />
				</MemoryRouter>
			</AuthProvider>
		),
	],
};

export default meta;
type Story = StoryObj<typeof SaveScreen>;

/** The button of a signed-out visitor. */
export const SignedOut: Story = {};

/** The lookup of the user runs, so the button waits. */
export const Loading: Story = { parameters: { gateway: lookingUpTheUser } };

/** A press asks the signed-out visitor to sign in. */
export const SignInAsked: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "Sign in to save these filters and columns.";

		const button = within(canvasElement).getByRole("button");
		await waitFor(() => {
			if (button.hasAttribute("disabled")) throw new Error("still loading");
		});
		await userEvent.click(button);
		const dialog = within(await screen.findByRole("alertdialog"));
		const result = dialog.getByText(/^Sign in to save/);

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** The dialog on a phone. */
export const SignInAskedOnPhone: Story = {
	...SignInAsked,
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** The visitor is back from the sign-in, so the page asks for a name by itself. */
export const NameAskedAfterSignIn: Story = {
	parameters: { gateway: alwaysAuthenticatedAuth() },
	beforeEach: () =>
		storePendingSave(localStorage, { screen: fakeScreenSettings }, Date.now()),
	play: async () => {
		const expectedResult = "Save this screen";

		const result = await screen.findByRole("heading", { name: expectedResult });

		await expect(result).toHaveTextContent(expectedResult);
	},
};
