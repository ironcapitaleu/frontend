import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FailedApiKeyRequest, UnknownApiKey } from "../lib/apiKeys/errors";
import type { ApiKeyGateway, ApiKeyList } from "../lib/apiKeys/gateway";
import { ItemName } from "../lib/domain/itemName";
import { alwaysFailingApiKeys } from "../test/fixtures/apiKeys/always-failing";
import {
	FAKE_MCP_URL,
	FAKE_SECRET,
	inMemoryApiKeys,
} from "../test/fixtures/apiKeys/in-memory";
import { fakeActiveKey, fakeRevokedKey } from "../test/fixtures/apiKeys/keys";
import { useApiKeys } from "./useApiKeys";

type Hook = ReturnType<typeof useApiKeys>;

const namesOf = ({ state }: Hook) =>
	state.status === "ready" ? state.list.keys.map(({ name }) => name) : null;

/** Answers the first load as `gateway` does, and each later one with `later`. */
function withLaterLoads(
	gateway: ApiKeyGateway,
	later: ApiKeyGateway["listKeys"],
): ApiKeyGateway {
	let loads = 0;
	return {
		...gateway,
		listKeys: () => {
			loads += 1;
			return loads === 1 ? gateway.listKeys() : later();
		},
	};
}

async function renderLoaded(gateway: ApiKeyGateway) {
	const { result } = renderHook(() => useApiKeys(gateway));
	await waitFor(() => {
		if (result.current.state.status === "loading") throw new Error("loading");
	});
	return result;
}

describe("useApiKeys", () => {
	it("should be loading when the first load runs", async () => {
		const gateway = inMemoryApiKeys();

		const expectedResult = { status: "loading" };

		const { result: hook } = renderHook(() => useApiKeys(gateway));
		const result = hook.current.state;
		await act(async () => {});

		expect(result).toEqual(expectedResult);
	});

	it("should hold the list when the load succeeds", async () => {
		const expectedResult = {
			status: "ready",
			list: { keys: [fakeActiveKey, fakeRevokedKey], maxActive: 5 },
			reloadFailure: null,
		};

		const hook = await renderLoaded(
			inMemoryApiKeys([fakeActiveKey, fakeRevokedKey], 5),
		);
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should hold the failure when the load fails", async () => {
		const failure = new FailedApiKeyRequest("HTTP status 503");

		const expectedResult = { status: "failed", failure };

		const hook = await renderLoaded(alwaysFailingApiKeys(failure));
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should hold the list when a retry succeeds after a failure", async () => {
		const working = inMemoryApiKeys([fakeActiveKey]);
		let loads = 0;
		const hook = await renderLoaded({
			...working,
			listKeys: async () => {
				loads += 1;
				if (loads === 1) throw new FailedApiKeyRequest();
				return working.listKeys();
			},
		});

		const expectedResult = ["Data export"];

		await act(() => hook.current.retry());
		const result = namesOf(hook.current);

		expect(result).toEqual(expectedResult);
	});

	it("should put the new key first in the list when a key is created", async () => {
		const hook = await renderLoaded(inMemoryApiKeys([fakeActiveKey]));

		const expectedResult = ["Server", "Data export"];

		await act(() => hook.current.create(ItemName.parse("Server")));
		const result = namesOf(hook.current);

		expect(result).toEqual(expectedResult);
	});

	it("should return the full key when the load after the creation does not answer", async () => {
		const hook = await renderLoaded(
			withLaterLoads(inMemoryApiKeys(), () => new Promise(() => {})),
		);

		const expectedResult = {
			name: "Server",
			secret: FAKE_SECRET,
			mcpUrl: FAKE_MCP_URL,
		};

		const result = await act(() =>
			hook.current.create(ItemName.parse("Server")),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the list and hold the failure when a later load fails", async () => {
		const failure = new FailedApiKeyRequest("HTTP status 503");
		const hook = await renderLoaded(
			withLaterLoads(inMemoryApiKeys([fakeActiveKey]), async () => {
				throw failure;
			}),
		);

		const expectedResult = {
			status: "ready",
			list: { keys: [fakeActiveKey], maxActive: null },
			reloadFailure: failure,
		};

		await act(() => hook.current.create(ItemName.parse("Server")));
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["create", (hook: Hook) => hook.create(ItemName.parse("Server"))],
		["revoke", (hook: Hook) => hook.revoke("key-2")],
	])("should load the list again when %s fails", async (_, change) => {
		const hook = await renderLoaded({
			...alwaysFailingApiKeys(),
			listKeys: withLaterLoads(inMemoryApiKeys([fakeActiveKey]), async () => ({
				keys: [fakeRevokedKey],
				maxActive: null,
			})).listKeys,
		});

		const expectedResult = ["First test"];

		await act(() => change(hook.current).catch(() => {}));
		const result = namesOf(hook.current);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the list when a retry after a failed later load fails", async () => {
		const hook = await renderLoaded(
			withLaterLoads(inMemoryApiKeys([fakeActiveKey]), async () => {
				throw new FailedApiKeyRequest();
			}),
		);
		await act(() => hook.current.create(ItemName.parse("Server")));

		const expectedResult = ["Data export"];

		await act(() => hook.current.retry());
		const result = namesOf(hook.current);

		expect(result).toEqual(expectedResult);
	});

	it("should reject when a revocation fails and the load after it does not answer", async () => {
		const failure = new FailedApiKeyRequest("HTTP status 503");
		const hook = await renderLoaded({
			...alwaysFailingApiKeys(failure),
			listKeys: withLaterLoads(inMemoryApiKeys(), () => new Promise(() => {}))
				.listKeys,
		});

		const expectedResult = failure;

		const result = await act(() =>
			hook.current.revoke("key-2").catch((error: unknown) => error),
		);

		expect(result).toBe(expectedResult);
	});

	it("should be loading when a retry runs after a failed first load", async () => {
		const hook = await renderLoaded(
			withLaterLoads(alwaysFailingApiKeys(), () => new Promise(() => {})),
		);

		const expectedResult = { status: "loading" };

		act(() => {
			hook.current.retry();
		});
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should drop the list of the old gateway when the load of the new one fails", async () => {
		const failure = new FailedApiKeyRequest("HTTP status 503");
		const { result: hook, rerender } = renderHook(useApiKeys, {
			initialProps: inMemoryApiKeys([fakeActiveKey]),
		});
		await act(async () => {});

		const expectedResult = { status: "failed", failure };

		rerender(alwaysFailingApiKeys(failure));
		await act(async () => {});
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should keep the list of the new gateway when a change on the old one answers late", async () => {
		let answer = () => {};
		const oldGateway: ApiKeyGateway = {
			...inMemoryApiKeys([fakeRevokedKey]),
			revokeKey: () =>
				new Promise((resolve) => {
					answer = resolve;
				}),
		};
		const { result: hook, rerender } = renderHook(useApiKeys, {
			initialProps: oldGateway,
		});
		await act(async () => {});
		act(() => {
			hook.current.revoke("key-1");
		});
		rerender(inMemoryApiKeys([fakeActiveKey]));
		await act(async () => {});

		const expectedResult = ["Data export"];

		await act(async () => answer());
		const result = namesOf(hook.current);

		expect(result).toEqual(expectedResult);
	});

	it("should show the key as revoked when it is revoked", async () => {
		const hook = await renderLoaded(inMemoryApiKeys([fakeActiveKey]));

		const expectedResult = {
			status: "ready",
			list: {
				keys: [
					{ ...fakeActiveKey, revokedAt: new Date("2026-12-24T12:00:00Z") },
				],
				maxActive: null,
			},
			reloadFailure: null,
		};

		await act(() => hook.current.revoke(fakeActiveKey.id));
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should drop the key from the list when it no longer exists at the revocation", async () => {
		const lists: ApiKeyList[] = [
			{ keys: [fakeActiveKey], maxActive: null },
			{ keys: [], maxActive: null },
		];
		const hook = await renderLoaded({
			...alwaysFailingApiKeys(new UnknownApiKey()),
			listKeys: async () => lists.shift() as ApiKeyList,
		});

		const expectedResult: string[] = [];

		await act(() => hook.current.revoke(fakeActiveKey.id));
		const result = namesOf(hook.current);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["create", (hook: Hook) => hook.create(ItemName.parse("Server"))],
		["revoke", (hook: Hook) => hook.revoke("key-1")],
	])("should reject with the failure when %s fails", async (_, change) => {
		const failure = new FailedApiKeyRequest("HTTP status 503");
		const hook = await renderLoaded(alwaysFailingApiKeys(failure));

		const expectedResult = failure;

		const result = await act(() =>
			change(hook.current).catch((error: unknown) => error),
		);

		expect(result).toBe(expectedResult);
	});

	it("should keep the newest list when an older load answers last", async () => {
		const answers: ((list: ApiKeyList) => void)[] = [];
		const gateway = {
			...inMemoryApiKeys(),
			listKeys: () =>
				new Promise<ApiKeyList>((resolve) => {
					answers.push(resolve);
				}),
		};
		const { result: hook } = renderHook(() => useApiKeys(gateway));
		act(() => {
			hook.current.retry();
		});

		const expectedResult = ["Data export"];

		await act(async () => answers[1]({ keys: [fakeActiveKey], maxActive: 5 }));
		await act(async () => answers[0]({ keys: [fakeRevokedKey], maxActive: 5 }));
		const result = namesOf(hook.current);

		expect(result).toEqual(expectedResult);
	});
});
