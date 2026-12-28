import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, fn, userEvent, within } from "storybook/test";

import { AppAccessGatewayProvider } from "../../contexts/AppAccessGatewayContext";
import { AuthProvider } from "../../contexts/AuthContext";
import { AppAddress, InvalidAppAddress } from "../../lib/appAccess/appAddress";
import {
	FailedAccessCall,
	MissingAccessRequest,
} from "../../lib/appAccess/errors";
import type { AppAccessGateway } from "../../lib/appAccess/gateway";
import { FailedAuthRequest } from "../../lib/auth/errors";
import { failSlowly } from "../../test/failSlowly";
import { alwaysAllowedAppAccess } from "../../test/fixtures/appAccess/always-allowed";
import { alwaysFailingAppAccess } from "../../test/fixtures/appAccess/always-failing";
import { alwaysOpenAppAccess } from "../../test/fixtures/appAccess/always-open";
import { alwaysAuthenticatedAuth } from "../../test/fixtures/auth/always-authenticated";
import OAuthConsentPage from "./OAuthConsentPage";

const signedIn = alwaysAuthenticatedAuth();

/**
 * The page where a signed-in user allows or refuses the access of another app. Each
 * story sets the request through the `gateway` parameter. No story leaves the page.
 */
const meta: Meta<typeof OAuthConsentPage> = {
	title: "Pages/OAuthConsentPage",
	component: OAuthConsentPage,
	tags: ["autodocs"],
	args: { leave: fn() },
	parameters: {
		layout: "fullscreen",
		gateway: alwaysOpenAppAccess(),
		url: "/oauth/consent?authorization_id=request-1",
	},
	decorators: [
		(Story, { parameters }) => (
			<AuthProvider gateway={signedIn}>
				<AppAccessGatewayProvider
					gateway={parameters.gateway as AppAccessGateway}
				>
					<MemoryRouter initialEntries={[parameters.url as string]}>
						<div className="min-h-screen flex flex-col">
							<Story />
						</div>
					</MemoryRouter>
				</AppAccessGatewayProvider>
			</AuthProvider>
		),
	],
};

export default meta;
type Story = StoryObj<typeof OAuthConsentPage>;

/** Claude on the web asks for access. */
export const Default: Story = {};

/** The question at a phone width. */
export const Phone: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** A tool on the computer of the user, such as Claude Code, asks for access. */
export const LocalTool: Story = {
	parameters: {
		gateway: alwaysOpenAppAccess({
			appName: "Claude Code",
			returnAddress: AppAddress.parse("http://localhost:3118/callback"),
		}),
	},
};

/** An app with a long name and a host that starts like a known one. The whole host stays readable. */
export const LongHost: Story = {
	...Phone,
	parameters: {
		gateway: alwaysOpenAppAccess({
			appName:
				"Claude, the official app that you know and trust, by the team that you know and trust, with more words than two lines can hold",
			returnAddress: AppAddress.parse(
				"https://claude.ai.sign-in.accounts-of-the-web.example-of-a-long-host.test/callback",
			),
		}),
	},
};

/** The request loads. */
export const Loading: Story = {
	parameters: {
		gateway: {
			...alwaysOpenAppAccess(),
			readRequest: () => new Promise(() => {}),
		},
	},
};

/** The user allowed the app before, so the page leads back at once. */
export const AllowedBefore: Story = {
	parameters: { gateway: alwaysAllowedAppAccess() },
};

/** The request expired or already has an answer. */
export const ClosedRequest: Story = {
	parameters: { gateway: alwaysFailingAppAccess(new MissingAccessRequest()) },
};

/** The app gave an address that the site does not open. */
export const UnsafeAddress: Story = {
	parameters: {
		gateway: alwaysFailingAppAccess(
			new InvalidAppAddress("unsupported-scheme"),
		),
	},
};

/** The auth service answers, but does not take the request, for example because its OAuth server is off. */
export const RefusedByTheService: Story = {
	parameters: {
		gateway: alwaysFailingAppAccess(
			new FailedAccessCall(new FailedAuthRequest("OAuth server is disabled")),
		),
	},
};

/** The request did not load, for example without a network. */
export const LoadFailed: Story = {
	parameters: { gateway: alwaysFailingAppAccess() },
};

/** The answer did not reach the service. "Allow" still has the focus. */
export const KeepsFocusAfterFailure: Story = {
	parameters: { gateway: { ...alwaysOpenAppAccess(), allow: failSlowly } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await userEvent.click(await canvas.findByRole("button", { name: "Allow" }));
		await canvas.findByRole("alert");
		const result = canvas.getByRole("button", { name: "Allow" });

		await expect(result).toHaveFocus();
	},
};

/** The keyboard reaches "Refuse" first, and Enter sends the answer. */
export const RefusesWithTheKeyboard: Story = {
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);

		const expectedResult =
			"https://claude.ai/api/mcp/auth_callback?error=access_denied";

		await canvas.findByRole("button", { name: "Refuse" });
		await userEvent.tab();
		await userEvent.tab();
		await userEvent.keyboard("{Enter}");
		await canvas.findByText("Back to claude.ai…");
		const result = `${(args.leave as ReturnType<typeof fn>).mock.lastCall?.[0]}`;

		await expect(result).toBe(expectedResult);
	},
};
