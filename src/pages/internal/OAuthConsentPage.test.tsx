import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AppAccessGatewayContext } from "../../contexts/AppAccessGatewayContext";
import { InvalidAppAddress } from "../../lib/appAccess/appAddress";
import {
	FailedAccessCall,
	MissingAccessRequest,
} from "../../lib/appAccess/errors";
import type { AppAccessGateway } from "../../lib/appAccess/gateway";
import { FailedAuthRequest } from "../../lib/auth/errors";
import type { AuthGateway } from "../../lib/auth/gateway";
import { alwaysAllowedAppAccess } from "../../test/fixtures/appAccess/always-allowed";
import { alwaysFailingAppAccess } from "../../test/fixtures/appAccess/always-failing";
import { alwaysOpenAppAccess } from "../../test/fixtures/appAccess/always-open";
import { alwaysAuthenticatedAuth } from "../../test/fixtures/auth/always-authenticated";
import { alwaysUnauthenticatedAuth } from "../../test/fixtures/auth/always-unauthenticated";
import { signedOutUntilSignInAuth } from "../../test/fixtures/auth/signed-out-until-sign-in";
import { cleanup, render, screen } from "../../test/render";
import AuthConfirmPage from "./AuthConfirmPage";
import LoginPage from "./LoginPage";
import OAuthConsentPage from "./OAuthConsentPage";

const REQUEST = "/oauth/consent?authorization_id=request-1";
const QUESTION = "Allow access to your account?";

/** Renders the page with the pages of the sign-in. Returns the addresses that the page opened. */
function renderPage({
	access = alwaysOpenAppAccess(),
	auth = alwaysAuthenticatedAuth(),
	at = REQUEST,
}: {
	access?: AppAccessGateway;
	auth?: AuthGateway;
	at?: string;
} = {}): string[] {
	const opened: string[] = [];
	render(
		<StrictMode>
			<AppAccessGatewayContext value={access}>
				<Routes>
					<Route
						path="/oauth/consent"
						element={<OAuthConsentPage leave={(to) => opened.push(to.value)} />}
					/>
					<Route path="/login" element={<LoginPage />} />
					<Route path="/auth/confirm" element={<AuthConfirmPage />} />
				</Routes>
			</AppAccessGatewayContext>
		</StrictMode>,
		{ gateway: auth, initialEntries: [at] },
	);
	return opened;
}

const button = (name: string) => screen.findByRole("button", { name });
const heading = (name: string) => screen.findByRole("heading", { name });

afterEach(() => localStorage.clear());

describe("OAuthConsentPage", () => {
	it("should show the host of the address when an app asks for access", async () => {
		renderPage();

		const expectedResult = "claude.ai";

		const result = await screen.findByText("claude.ai");

		expect(result).toHaveTextContent(expectedResult);
	});

	it.each([
		["Allow", "https://claude.ai/api/mcp/auth_callback?code=sample"],
		["Refuse", "https://claude.ai/api/mcp/auth_callback?error=access_denied"],
	])(
		"should lead back to the app when the user clicks %s",
		async (name, address) => {
			const opened = renderPage();

			const expectedResult = [address];

			await userEvent.setup().click(await button(name));
			const result = opened;

			expect(result).toEqual(expectedResult);
		},
	);

	it("should send one answer when the user clicks Allow twice", async () => {
		const allow = vi.fn(() => new Promise<never>(() => {}));
		renderPage({ access: { ...alwaysOpenAppAccess(), allow } });

		const expectedResult = 1;

		await userEvent.setup().dblClick(await button("Allow"));
		const result = allow.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should turn off Refuse when Allow runs", async () => {
		const allow = () => new Promise<never>(() => {});
		renderPage({ access: { ...alwaysOpenAppAccess(), allow } });

		const expectedResult = "true";

		await userEvent.setup().click(await button("Allow"));
		const result = (await button("Refuse")).getAttribute("aria-disabled");

		expect(result).toBe(expectedResult);
	});

	it("should lead back without a question when the user allowed the app before", async () => {
		const opened = renderPage({ access: alwaysAllowedAppAccess() });

		const expectedResult = ["https://claude.ai/api/mcp/auth_callback"];

		await screen.findByText("Back to claude.ai…");
		const result = opened;

		expect(result).toEqual(expectedResult);
	});

	it("should read the request once when React runs each effect twice", async () => {
		const access = alwaysOpenAppAccess();
		const readRequest = vi.fn(access.readRequest);
		renderPage({ access: { ...access, readRequest } });

		const expectedResult = 1;

		await heading(QUESTION);
		const result = readRequest.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["the ID is missing", { at: "/oauth/consent" }],
		["the ID is no ID", { at: "/oauth/consent?authorization_id=../logout" }],
		[
			"the request is closed",
			{ access: alwaysFailingAppAccess(new MissingAccessRequest()) },
		],
	])(
		"should say that the request is not open when %s",
		async (_condition, world) => {
			renderPage(world);

			const expectedResult = "This request is not open";

			const result = await heading("This request is not open");

			expect(result).toHaveTextContent(expectedResult);
		},
	);

	it("should offer no answer when the site does not open the address of the app", async () => {
		renderPage({
			access: alwaysFailingAppAccess(
				new InvalidAppAddress("unsupported-scheme"),
			),
		});

		const expectedResult = 0;

		await heading("We cannot open this app");
		const result = screen.queryAllByRole("button").length;

		expect(result).toBe(expectedResult);
	});

	it("should show the request when the second load works", async () => {
		const access = alwaysOpenAppAccess();
		const readRequest = vi
			.fn(access.readRequest)
			.mockRejectedValueOnce(new FailedAccessCall(new FailedAuthRequest()));
		renderPage({ access: { ...access, readRequest } });

		const expectedResult = QUESTION;

		await userEvent.setup().click(await button("Try again"));
		const result = await heading(QUESTION);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should keep the request open when the answer does not reach the service", async () => {
		const { allow } = alwaysFailingAppAccess();
		renderPage({ access: { ...alwaysOpenAppAccess(), allow } });

		const expectedResult = "Your answer did not reach us. Try again.";

		await userEvent.setup().click(await button("Allow"));
		const result = await screen.findByRole("alert");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should say that the request is not open when it closed before the answer", async () => {
		const { allow } = alwaysFailingAppAccess(new MissingAccessRequest());
		renderPage({ access: { ...alwaysOpenAppAccess(), allow } });

		const expectedResult = "This request is not open";

		await userEvent.setup().click(await button("Allow"));
		const result = await heading("This request is not open");

		expect(result).toHaveTextContent(expectedResult);
	});
});

describe("The return to an access request after a sign-in", () => {
	/** The fake reads the ID, so the test sees which request the page asked for. */
	function accessThatReads(ids: string[]): AppAccessGateway {
		const access = alwaysOpenAppAccess();
		return {
			...access,
			readRequest: (id) => {
				ids.push(id);
				return access.readRequest(id);
			},
		};
	}

	async function askForCode(user: ReturnType<typeof userEvent.setup>) {
		await user.click(await screen.findByLabelText("Email"));
		await user.paste("you@example.com");
		await user.click(await button("Continue with email"));
		await heading("Check your email");
	}

	it("should ask about the same request when the user enters the code", async () => {
		const ids: string[] = [];
		renderPage({
			access: accessThatReads(ids),
			auth: signedOutUntilSignInAuth(),
		});
		const user = userEvent.setup();

		const expectedResult = ["request-1"];

		await askForCode(user);
		await user.click(screen.getByLabelText("Code"));
		await user.paste("123456");
		await user.click(await button("Sign in"));
		await heading(QUESTION);
		const result = ids;

		expect(result).toEqual(expectedResult);
	});

	it("should ask about the same request when the user opens the link of the mail in a new tab", async () => {
		const ids: string[] = [];
		renderPage({ auth: alwaysUnauthenticatedAuth() });
		const user = userEvent.setup();
		await askForCode(user);
		cleanup();
		renderPage({
			access: accessThatReads(ids),
			auth: signedOutUntilSignInAuth(),
			at: "/auth/confirm?token_hash=abc123",
		});

		const expectedResult = ["request-1"];

		await user.click(await button("Sign in"));
		await heading(QUESTION);
		const result = ids;

		expect(result).toEqual(expectedResult);
	});

	it.each(["Google", "GitHub"])(
		"should ask about the same request when %s returns the user",
		async (provider) => {
			const ids: string[] = [];
			renderPage({ auth: alwaysUnauthenticatedAuth() });
			await userEvent.setup().click(await button(`Continue with ${provider}`));
			cleanup();
			renderPage({ access: accessThatReads(ids), at: "/login" });

			const expectedResult = ["request-1"];

			await heading(QUESTION);
			const result = ids;

			expect(result).toEqual(expectedResult);
		},
	);
});
