import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FailedAuthRequest } from "../lib/auth/errors";
import {
	fakeGoogleConnection,
	inMemoryConnections,
} from "../test/fixtures/auth/in-memory-connections";
import {
	type ProviderConnectionGateway,
	useProviderConnections,
} from "./useProviderConnections";

/** Runs the hook and waits for the answers that are there at once. */
async function renderSettled(gateway: ProviderConnectionGateway) {
	const { result: hook } = renderHook(() => useProviderConnections(gateway));
	await act(async () => {});
	return hook;
}

/** A gateway whose first load fails. */
function failingFirstLoad(): ProviderConnectionGateway {
	const working = inMemoryConnections();
	let loads = 0;
	return {
		...working,
		getProviderConnections: async () => {
			loads += 1;
			if (loads === 1) throw new FailedAuthRequest();
			return working.getProviderConnections();
		},
	};
}

/** A gateway that disconnects the account and then reports a failure. */
function failingAfterDisconnect(): ProviderConnectionGateway {
	const working = inMemoryConnections();
	return {
		...working,
		disconnectProvider: async (id) => {
			await working.disconnectProvider(id);
			return { error: new FailedAuthRequest() };
		},
	};
}

describe("useProviderConnections", () => {
	it("should be loading when the gateway did not answer yet", async () => {
		const gateway: ProviderConnectionGateway = {
			...inMemoryConnections(),
			getProviderConnections: () => new Promise(() => {}),
		};

		const expectedResult = { status: "loading" };

		const hook = await renderSettled(gateway);
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should hold the accounts when the load succeeds", async () => {
		const gateway = inMemoryConnections();

		const expectedResult = {
			status: "ready",
			connections: [fakeGoogleConnection],
		};

		const hook = await renderSettled(gateway);
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should be failed when the load fails", async () => {
		const gateway = failingFirstLoad();

		const expectedResult = { status: "failed" };

		const hook = await renderSettled(gateway);
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should hold the accounts when a retry succeeds after a failure", async () => {
		const hook = await renderSettled(failingFirstLoad());

		const expectedResult = {
			status: "ready",
			connections: [fakeGoogleConnection],
		};

		await act(async () => hook.current.retry());
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["succeeds", inMemoryConnections()],
		["fails after it removed the account", failingAfterDisconnect()],
	])(
		"should drop the account when the disconnection %s",
		async (_, gateway) => {
			const hook = await renderSettled(gateway);

			const expectedResult = { status: "ready", connections: [] };

			await act(async () => {
				await hook.current.disconnect("google-1");
			});
			const result = hook.current.state;

			expect(result).toEqual(expectedResult);
		},
	);

	it("should resolve the outcome of the gateway when the disconnection fails", async () => {
		const hook = await renderSettled(failingAfterDisconnect());

		const expectedResult = { error: new FailedAuthRequest() };

		const result = await act(() => hook.current.disconnect("google-1"));

		expect(result).toEqual(expectedResult);
	});
});
