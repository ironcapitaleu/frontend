import { afterEach, describe, expect, it, vi } from "vitest";

import { alwaysAuthenticatedAuth } from "../test/fixtures/auth/always-authenticated";
import { alwaysUnauthenticatedAuth } from "../test/fixtures/auth/always-unauthenticated";
import { fakeUser } from "../test/fixtures/auth/user";
import { act, render, renderHook, screen } from "../test/render";
import { AuthProvider, useAuthContext } from "./AuthContext";

function EmailProbe() {
	const { user } = useAuthContext();
	return <p>{user?.email ?? "no user"}</p>;
}

describe("useAuthContext", () => {
	it("should throw a guidance error when used outside an AuthProvider", () => {
		const expectedResult = "useAuthContext must be used within an AuthProvider";

		const result = () => renderHook(() => useAuthContext());

		expect(result).toThrow(expectedResult);
	});

	it("should expose the signed-in user's email to a consumer when the gateway is authenticated", async () => {
		render(<EmailProbe />, { gateway: alwaysAuthenticatedAuth() });

		const expectedResult = fakeUser.email as string;

		const result = await screen.findByText(expectedResult);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should expose no user when the site has no accounts and the browser holds a session", async () => {
		render(<EmailProbe />, {
			gateway: alwaysAuthenticatedAuth(),
			hasAccounts: false,
		});

		const expectedResult = "no user";

		// The gateway answers with a user within this wait.
		await act(async () => {});
		const result = screen.getByRole("paragraph").textContent;

		expect(result).toBe(expectedResult);
	});
});

describe("AuthProvider without accounts", () => {
	it("should ask the gateway for no user when the site has no accounts", async () => {
		const getCurrentUser = vi.fn(async () => null);
		const onUserChange = vi.fn(() => () => {});
		render(<EmailProbe />, {
			gateway: { ...alwaysAuthenticatedAuth(), getCurrentUser, onUserChange },
			hasAccounts: false,
		});

		const expectedResult = [0, 0];

		await act(async () => {});
		const result = [getCurrentUser, onUserChange].map(
			({ mock }) => mock.calls.length,
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("AuthProvider", () => {
	afterEach(() => {
		vi.stubEnv("VITE_ACCOUNTS", undefined);
	});

	it.each([
		["have no accounts", "off", false],
		["have accounts", undefined, true],
	])(
		"should %s when VITE_ACCOUNTS is %s",
		async (_name, value, expectedResult) => {
			vi.stubEnv("VITE_ACCOUNTS", value);
			const gateway = alwaysUnauthenticatedAuth();

			const { result: hook } = renderHook(() => useAuthContext(), {
				wrapper: ({ children }) => (
					<AuthProvider gateway={gateway}>{children}</AuthProvider>
				),
			});
			await act(async () => {});
			const result = hook.current.hasAccounts;

			expect(result).toBe(expectedResult);
		},
	);
});
