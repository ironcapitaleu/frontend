import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { toast } from "../components/ui/sonner";
import { AuthProvider, useAuthContext } from "../contexts/AuthContext";
import type { AuthGateway } from "../lib/auth/gateway";
import { alwaysFailingAuth } from "../test/fixtures/auth/always-failing";
import { signedInUntilSignOutAuth } from "../test/fixtures/auth/signed-in-until-sign-out";
import { fakeUser } from "../test/fixtures/auth/user";
import { useSignOut } from "./useSignOut";

/** A gateway whose first sign-out never ends. A second one signs the user out. */
function signOutOnSecondCallAuth(): AuthGateway {
	const gateway = signedInUntilSignOutAuth();
	let calls = 0;
	const signOut: AuthGateway["signOut"] = () => {
		calls += 1;
		return calls === 1 ? new Promise(() => {}) : gateway.signOut();
	};
	return {
		...gateway,
		signOut,
		signOutEverywhere: signOut,
	};
}

describe("useSignOut", () => {
	afterEach(() => {
		toast.dismiss();
	});

	it.each(["signOut", "signOutEverywhere"] as const)(
		"should keep the user when %s is called while a sign-out runs",
		async (second) => {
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
				hook.current[second]();
			});
			const result = hook.current.user;

			expect(result).toEqual(expectedResult);
		},
	);

	it("should keep the message for 10 seconds when the sign-out fails", async () => {
		const gateway = alwaysFailingAuth();
		const { result: hook } = await act(async () =>
			renderHook(() => useSignOut(), {
				wrapper: ({ children }) => (
					<AuthProvider gateway={gateway}>{children}</AuthProvider>
				),
			}),
		);

		const expectedResult = 10_000;

		await act(() => hook.current.signOutEverywhere());
		const [shown] = toast.getToasts();
		const result = "duration" in shown ? shown.duration : null;

		expect(result).toBe(expectedResult);
	});

	it("should close the message of the old failure when a sign-out with another button works", async () => {
		const gateway: AuthGateway = {
			...signedInUntilSignOutAuth(),
			signOutEverywhere: alwaysFailingAuth().signOutEverywhere,
		};
		const { result: hook } = await act(async () =>
			renderHook(() => ({ page: useSignOut(), header: useSignOut() }), {
				wrapper: ({ children }) => (
					<AuthProvider gateway={gateway}>{children}</AuthProvider>
				),
			}),
		);

		const expectedResult = ["You are signed out."];

		await act(() => hook.current.page.signOutEverywhere());
		await act(() => hook.current.header.signOut());
		const result = toast
			.getToasts()
			.map((shown) => ("title" in shown ? shown.title : null));

		expect(result).toEqual(expectedResult);
	});
});
