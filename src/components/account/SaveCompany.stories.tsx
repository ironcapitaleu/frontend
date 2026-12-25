import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";

import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/contexts/AuthContext";
import type { AuthGateway } from "@/lib/auth/gateway";
import {
	PENDING_SAVE_KEY,
	storePendingSave,
} from "@/lib/savedItems/pendingSave";
import { alwaysAuthenticatedAuth } from "../../test/fixtures/auth/always-authenticated";
import { alwaysUnauthenticatedAuth } from "../../test/fixtures/auth/always-unauthenticated";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { SaveCompany } from "./SaveCompany";
import type { SaveCompanyButtonProps } from "./SaveCompanyButton";

const nike = { cik: "0000320187", name: "NIKE, Inc." };
const signedOut = alwaysUnauthenticatedAuth();
const signedIn = alwaysAuthenticatedAuth();
const lookingUpTheUser: AuthGateway = {
	...signedOut,
	getCurrentUser: () => new Promise(() => {}),
};

/** Creates the gateway on mount, so a second run starts with no saved company. */
function WithNewGateway({ company }: Pick<SaveCompanyButtonProps, "company">) {
	const [gateway] = useState(() => inMemorySavedItems());
	return <SaveCompany gateway={gateway} company={company} />;
}

/**
 * The "Save" button of a company for any visitor. Each story injects an auth
 * gateway through the `gateway` parameter. The saved items are sample data.
 */
const meta: Meta<typeof SaveCompany> = {
	title: "Components/Account/SaveCompany",
	component: SaveCompany,
	tags: ["autodocs"],
	parameters: { gateway: signedOut },
	args: { gateway: inMemorySavedItems(), company: nike },
	beforeEach: () => () => localStorage.removeItem(PENDING_SAVE_KEY),
	decorators: [
		(Story, { parameters }) => (
			<AuthProvider gateway={parameters.gateway as AuthGateway}>
				<MemoryRouter>
					<Story />
					<Toaster />
				</MemoryRouter>
			</AuthProvider>
		),
	],
};

export default meta;
type Story = StoryObj<typeof SaveCompany>;

const ask = async (canvasElement: HTMLElement) => {
	const canvas = within(canvasElement);
	const button = await waitFor(() => {
		const found = canvas.getByRole("button", { name: "Save NIKE, Inc." });
		// During the first lookup of the user, a press does nothing.
		if (found.ariaDisabled === "true") throw new Error("still loading");
		return found;
	});
	await userEvent.click(button);
	return within(await screen.findByRole("alertdialog"));
};

/** The button of a signed-out visitor. */
export const SignedOut: Story = {};

/** The lookup of the user runs, so the button waits. */
export const Loading: Story = {
	parameters: { gateway: lookingUpTheUser },
};

/** A press asks the signed-out visitor to sign in. */
export const SignInAsked: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "To save NIKE, Inc., sign in first.";

		const dialog = await ask(canvasElement);
		const result = dialog.getByText(/sign in first/);

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** The dialog on a phone. */
export const SignInAskedOnPhone: Story = {
	...SignInAsked,
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** "Not now" closes the dialog, and the focus is back on the button. */
export const Declined: Story = {
	play: async ({ canvasElement }) => {
		const dialog = await ask(canvasElement);

		await userEvent.click(dialog.getByRole("button", { name: "Not now" }));
		const result = within(canvasElement).getByRole("button", { hidden: true });

		await waitFor(() => expect(result).toHaveFocus());
	},
};

/** The visitor is back from the sign-in, so the button saves the company by itself. */
export const SavedAfterSignIn: Story = {
	parameters: { gateway: signedIn },
	render: ({ company }) => <WithNewGateway company={company} />,
	beforeEach: () => storePendingSave(localStorage, nike, Date.now()),
	play: async ({ canvasElement }) => {
		const expectedResult = "Saved";

		const result = await within(canvasElement).findByRole("button", {
			name: "Saved. Remove NIKE, Inc.",
		});

		await expect(result).toHaveTextContent(expectedResult);
	},
};
