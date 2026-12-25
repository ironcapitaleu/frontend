import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AuthProvider, useAuthContext } from "../contexts/AuthContext";
import type { AuthGateway } from "../lib/auth/gateway";
import { signedInUntilSignOutAuth } from "../test/fixtures/auth/signed-in-until-sign-out";
import { fakeUser } from "../test/fixtures/auth/user";
import { useSignOut } from "./useSignOut";

/** A gateway whose first sign-out never ends. A second one signs the user out. */
function signOutOnSecondCallAuth(): AuthGateway {
	const gateway = signedInUntilSignOutAuth();
	let calls = 0;
	return {
		...gateway,
		signOut: () => {
			calls += 1;
			return calls === 1 ? new Promise(() => {}) : gateway.signOut();
		},
	};
}

describe("useSignOut", () => {
	it("should keep the user when a second call comes while the first one runs", async () => {
		const gateway = signOutOnSecondCallAuth();
		const { result: hook } = await act(async () =>
			renderHook(() => ({ ...useSignOut(), user: useAuthContext().user }), {
				wrapper: ({ children }) => (
					<AuthProvider gateway={gateway}>{children}</AuthProvider>
				),
			}),
		);

		const expectedResult = fakeUser;

		await act(async () => {
			hook.current.signOut();
		});
		await act(async () => {
			hook.current.signOut();
		});
		const result = hook.current.user;

		expect(result).toEqual(expectedResult);
	});
});
