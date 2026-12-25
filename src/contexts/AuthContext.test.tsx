import { describe, expect, it } from "vitest";

import { alwaysAuthenticatedAuth } from "../test/fixtures/auth/always-authenticated";
import { fakeUser } from "../test/fixtures/auth/user";
import { act, render, renderHook, screen } from "../test/render";
import { useAuthContext } from "./AuthContext";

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
