import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FailedApiKeyRequest, UnknownApiKey } from "../lib/apiKeys/errors";
import type { ApiKeyGateway, ApiKeyList } from "../lib/apiKeys/gateway";
import { KeyName } from "../lib/apiKeys/keyName";
import { alwaysFailingApiKeys } from "../test/fixtures/apiKeys/always-failing";
import {
	FAKE_SECRET,
	inMemoryApiKeys,
} from "../test/fixtures/apiKeys/in-memory";
import { fakeActiveKey, fakeRevokedKey } from "../test/fixtures/apiKeys/keys";
import { useApiKeys } from "./useApiKeys";

type Hook = ReturnType<typeof useApiKeys>;

const namesOf = ({ state }: Hook) =>
	state.status === "ready" ? state.list.keys.map(({ name }) => name) : null;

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

		await act(() => hook.current.create(KeyName.parse("Server")));
		const result = namesOf(hook.current);

		expect(result).toEqual(expectedResult);
	});

	it("should return the full key when the load after the creation fails", async () => {
		const hook = await renderLoaded({
			...alwaysFailingApiKeys(),
			createKey: inMemoryApiKeys().createKey,
		});

		const expectedResult = { name: "Server", secret: FAKE_SECRET };

		const result = await act(() =>
			hook.current.create(KeyName.parse("Server")),
		);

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
		["create", (hook: Hook) => hook.create(KeyName.parse("Server"))],
		["revoke", (hook: Hook) => hook.revoke("key-1")],
	])("should reject with the failure when %s fails", async (_, change) => {
		const failure = new FailedApiKeyRequest("HTTP status 503");
		const hook = await renderLoaded(alwaysFailingApiKeys(failure));

		const expectedResult = failure;

		const result = await change(hook.current).catch((error: unknown) => error);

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
