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

/** Calls the hook twice, as a page and the header do, with `overrides` in the gateway. */
async function renderPageAndHeader(overrides: Partial<AuthGateway>) {
	const gateway: AuthGateway = { ...signedInUntilSignOutAuth(), ...overrides };
	const { result } = await act(async () =>
		renderHook(() => ({ page: useSignOut(), header: useSignOut() }), {
			wrapper: ({ children }) => (
				<AuthProvider gateway={gateway}>{children}</AuthProvider>
			),
		}),
	);
	return result;
}

/** The texts of the open toasts. */
const shownToasts = () =>
	toast.getToasts().map((shown) => ("title" in shown ? shown.title : null));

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

	it("should close the message of a failed sign-out when another button signs out everywhere", async () => {
		const hook = await renderPageAndHeader({
			signOut: alwaysFailingAuth().signOut,
		});

		const expectedResult = [
			"You are signed out. Your other devices follow soon.",
		];

		await act(() => hook.current.page.signOut());
		await act(() => hook.current.header.signOutEverywhere());
		const result = shownToasts();

		expect(result).toEqual(expectedResult);
	});

	it("should keep the warning about other devices when another button signs out here", async () => {
		const hook = await renderPageAndHeader({
			signOutEverywhere: alwaysFailingAuth().signOutEverywhere,
		});

		const expectedResult = expect.arrayContaining([
			expect.stringMatching(/^Your other devices can still be signed in/),
		]);

		await act(() => hook.current.page.signOutEverywhere());
		await act(() => hook.current.header.signOut());
		const result = shownToasts();

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["signOut", "You are signed out."],
		[
			"signOutEverywhere",
			"You are signed out. Your other devices follow soon.",
		],
	] as const)(
		"should close the failure message when the retry of %s works",
		async (action, success) => {
			let calls = 0;
			const hook = await renderPageAndHeader({
				[action]: async () => {
					calls += 1;
					return calls === 1 ? alwaysFailingAuth()[action]() : { error: null };
				},
			});

			const expectedResult = [success];

			await act(() => hook.current.page[action]());
			await act(() => hook.current.page[action]());
			const result = shownToasts();

			expect(result).toEqual(expectedResult);
		},
	);
});
