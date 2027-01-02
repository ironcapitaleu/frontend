import { describe, expect, it, vi } from "vitest";

import { alwaysAuthenticatedAuth } from "../../test/fixtures/auth/always-authenticated";
import { fakeUser } from "../../test/fixtures/auth/user";
import { Email } from "../domain/email";
import {
	type AuthGatewayParts,
	authGatewayOnDemand,
} from "./authGatewayOnDemand";
import { FailedAuthRequest } from "./errors";
import type { AuthGateway } from "./gateway";

const OFFLINE = new Error("offline");

const NOT_LOADED = new FailedAuthRequest(
	"The sign-in did not load. Reload the page.",
	{ cause: OFFLINE },
);

/** A gateway in a browser that stores a session, unless `parts` say otherwise. */
function onDemand(parts: Partial<AuthGatewayParts>) {
	return authGatewayOnDemand({
		load: async () => alwaysAuthenticatedAuth(),
		canHoldUser: () => true,
		onSignInElsewhere: () => () => {},
		...parts,
	});
}

/** Loads that fail once and then give a gateway with a signed-in user. */
function failsOnce() {
	return vi
		.fn<() => Promise<AuthGateway>>()
		.mockRejectedValueOnce(OFFLINE)
		.mockResolvedValue(alwaysAuthenticatedAuth());
}

describe("authGatewayOnDemand", () => {
	it("should load nothing when the browser cannot hold a user", async () => {
		const load = vi.fn(async () => alwaysAuthenticatedAuth());
		const gateway = onDemand({ load, canHoldUser: () => false });

		const expectedResult = { user: null, loads: 0 };

		gateway.onUserChange(() => {});
		const user = await gateway.getCurrentUser();
		const result = { user, loads: load.mock.calls.length };

		expect(result).toEqual(expectedResult);
	});

	it("should ask the real gateway for the user when a sign-in loaded it", async () => {
		const gateway = onDemand({ canHoldUser: () => false });
		await gateway.sendSignInCode(Email.parse("ada@example.com"));

		const expectedResult = fakeUser;

		const result = await gateway.getCurrentUser();

		expect(result).toEqual(expectedResult);
	});

	it("should subscribe the listener when a sign-in loads the gateway later", async () => {
		const listener = vi.fn();
		const onUserChange = vi.fn(() => () => {});
		const gateway = onDemand({
			load: async () => ({ ...alwaysAuthenticatedAuth(), onUserChange }),
			canHoldUser: () => false,
		});
		gateway.onUserChange(listener);

		const expectedResult = [[listener]];

		await gateway.sendSignInCode(Email.parse("ada@example.com"));
		const result = onUserChange.mock.calls;

		expect(result).toEqual(expectedResult);
	});

	it("should load the gateway when another tab signs a user in", () => {
		let signInElsewhere = () => {};
		const load = vi.fn(async () => alwaysAuthenticatedAuth());
		const gateway = onDemand({
			load,
			canHoldUser: () => false,
			onSignInElsewhere: (listener) => {
				signInElsewhere = listener;
				return () => {};
			},
		});
		gateway.onUserChange(() => {});

		const expectedResult = 1;

		signInElsewhere();
		const result = load.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should load the real gateway once when two calls need it", async () => {
		const load = vi.fn(async () => alwaysAuthenticatedAuth());
		const gateway = onDemand({ load });

		const expectedResult = 1;

		await Promise.all([gateway.getCurrentUser(), gateway.signOut()]);
		const result = load.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should pass on every argument when an action runs", async () => {
		const signInWithProvider = vi.fn(async () => ({ error: null }));
		const gateway = onDemand({
			load: async () => ({
				...alwaysAuthenticatedAuth(),
				signInWithProvider,
			}),
		});

		const expectedResult = [["github", "https://arkadic.dev/account"]];

		await gateway.signInWithProvider("github", "https://arkadic.dev/account");
		const result = signInWithProvider.mock.calls;

		expect(result).toEqual(expectedResult);
	});

	it("should report an error when the code does not load for an action", async () => {
		const gateway = onDemand({ load: failsOnce() });

		const expectedResult = { error: NOT_LOADED };

		const result = await gateway.signOut();

		expect(result).toEqual(expectedResult);
	});

	it("should reject when the code does not load for a lookup", async () => {
		const gateway = onDemand({ load: failsOnce() });

		const expectedResult = NOT_LOADED;

		const result = gateway.getCurrentUser();

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should load the code again when it did not load before", async () => {
		const gateway = onDemand({ load: failsOnce() });
		await gateway.signOut();

		const expectedResult = fakeUser;

		const result = await gateway.getCurrentUser();

		expect(result).toEqual(expectedResult);
	});

	it("should subscribe the listener when the second try loads the gateway", async () => {
		const listener = vi.fn();
		const onUserChange = vi.fn(() => () => {});
		const gateway = onDemand({
			load: vi
				.fn<() => Promise<AuthGateway>>()
				.mockRejectedValueOnce(OFFLINE)
				.mockResolvedValue({ ...alwaysAuthenticatedAuth(), onUserChange }),
		});
		gateway.onUserChange(listener);
		await gateway.signOut();

		const expectedResult = [[listener]];

		await gateway.signOut();
		const result = onUserChange.mock.calls;

		expect(result).toEqual(expectedResult);
	});

	it("should end the subscription when the listener left after the load", async () => {
		const unsubscribe = vi.fn();
		const gateway = onDemand({
			load: async () => ({
				...alwaysAuthenticatedAuth(),
				onUserChange: () => unsubscribe,
			}),
		});
		const leave = gateway.onUserChange(() => {});
		await gateway.getCurrentUser();

		const expectedResult = 1;

		leave();
		const result = unsubscribe.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should never subscribe when the listener left before the load", async () => {
		const onUserChange = vi.fn(() => () => {});
		const gateway = onDemand({
			load: async () => ({
				...alwaysAuthenticatedAuth(),
				onUserChange,
			}),
		});

		const expectedResult = 0;

		gateway.onUserChange(() => {})();
		await gateway.getCurrentUser();
		const result = onUserChange.mock.calls.length;

		expect(result).toBe(expectedResult);
	});
});
