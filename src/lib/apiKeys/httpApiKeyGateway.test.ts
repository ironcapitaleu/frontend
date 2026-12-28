import { describe, expect, it } from "vitest";

import { ItemName } from "../domain/itemName";
import {
	DuplicateKeyName,
	ExceededKeyLimit,
	FailedApiKeyRequest,
	MissingApiAccess,
	UnknownApiKey,
} from "./errors";
import { httpApiKeyGateway } from "./httpApiKeyGateway";

const BASE_URL = "https://api.arkadic.test";
const KEY_ENTRY = {
	key_id: "key-1",
	name: "Data export",
	display_prefix: "ak_test_7f3a",
	environment: "test",
	created_at: "2026-11-02T09:00:00Z",
	last_used_at: null,
	revoked_at: "2026-11-05T09:00:00Z",
};
const signedIn = async () => "access-token";

/** A fake `fetch` that answers with `answer` and keeps each request. */
function fakeFetch(answer: Response) {
	const requests: { url: string; init: RequestInit | undefined }[] = [];
	const send: typeof fetch = async (url, init) => {
		requests.push({ url: String(url), init });
		return answer;
	};
	return { requests, send };
}

/** Returns what `call` rejects with. */
function rejectionOf(call: Promise<unknown>): Promise<unknown> {
	return call.then(
		() => null,
		(error) => error,
	);
}

describe("httpApiKeyGateway", () => {
	it("should resolve the keys when the API answers the list", async () => {
		const { send } = fakeFetch(Response.json({ data: [KEY_ENTRY] }));
		const gateway = httpApiKeyGateway(BASE_URL, signedIn, send);

		const expectedResult = {
			keys: [
				{
					id: "key-1",
					name: "Data export",
					prefix: "ak_test_7f3a",
					createdAt: new Date("2026-11-02T09:00:00Z"),
					lastUsedAt: null,
					revokedAt: new Date("2026-11-05T09:00:00Z"),
				},
			],
			maxActive: null,
		};

		const result = await gateway.listKeys();

		expect(result).toEqual(expectedResult);
	});

	it("should send the access token when it requests the list", async () => {
		const { requests, send } = fakeFetch(Response.json({ data: [] }));
		const gateway = httpApiKeyGateway(BASE_URL, signedIn, send);

		const expectedResult = [
			{
				url: "https://api.arkadic.test/v1/account/api-keys",
				init: {
					method: "GET",
					headers: { Authorization: "Bearer access-token" },
					body: undefined,
					signal: expect.any(AbortSignal),
				},
			},
		];

		await gateway.listKeys();
		const result = requests;

		expect(result).toEqual(expectedResult);
	});

	it("should resolve the full key and the MCP address when the API creates a key", async () => {
		const { send } = fakeFetch(
			Response.json({ data: { name: "Laptop", key: "ak_test_SAMPLE" } }),
		);
		const gateway = httpApiKeyGateway(BASE_URL, signedIn, send);

		const expectedResult = {
			name: "Laptop",
			secret: "ak_test_SAMPLE",
			mcpUrl: "https://api.arkadic.test/mcp",
		};

		const result = await gateway.createKey(ItemName.parse("Laptop"));

		expect(result).toEqual(expectedResult);
	});

	it("should send the name as JSON when it creates a key", async () => {
		const { requests, send } = fakeFetch(
			Response.json({ data: { name: "Laptop", key: "ak_test_SAMPLE" } }),
		);
		const gateway = httpApiKeyGateway(BASE_URL, signedIn, send);

		const expectedResult = {
			method: "POST",
			headers: {
				Authorization: "Bearer access-token",
				"Content-Type": "application/json",
			},
			body: '{"name":"Laptop"}',
			signal: expect.any(AbortSignal),
		};

		await gateway.createKey(ItemName.parse("Laptop"));
		const result = requests[0].init;

		expect(result).toEqual(expectedResult);
	});

	it("should call the revoke route of the key when it revokes a key", async () => {
		const { requests, send } = fakeFetch(new Response(null, { status: 204 }));
		const gateway = httpApiKeyGateway(BASE_URL, signedIn, send);

		const expectedResult = {
			url: "https://api.arkadic.test/v1/account/api-keys/key-1/revoke",
			method: "POST",
		};

		await gateway.revokeKey("key-1");
		const [{ url, init }] = requests;
		const result = { url, method: init?.method };

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["api_key_limit_reached", 409, new ExceededKeyLimit()],
		["api_key_name_taken", 409, new DuplicateKeyName()],
		["api_key_not_found", 404, new UnknownApiKey()],
		["plan_required", 403, new MissingApiAccess()],
		["internal_error", 500, new FailedApiKeyRequest("HTTP status 500")],
	])(
		"should reject with the matching failure when the API answers %s",
		async (code, status, expectedResult) => {
			const { send } = fakeFetch(Response.json({ code }, { status }));
			const gateway = httpApiKeyGateway(BASE_URL, signedIn, send);

			const result = await rejectionOf(gateway.revokeKey("key-1"));

			expect(result).toEqual(expectedResult);
		},
	);

	it("should reject with the status when the error answer is not JSON", async () => {
		const { send } = fakeFetch(new Response("Bad gateway", { status: 502 }));
		const gateway = httpApiKeyGateway(BASE_URL, signedIn, send);

		const expectedResult = new FailedApiKeyRequest("HTTP status 502");

		const result = await rejectionOf(gateway.listKeys());

		expect(result).toEqual(expectedResult);
	});

	it("should reject with a key failure when the network fails", async () => {
		const send: typeof fetch = async () => {
			throw new TypeError("Failed to fetch");
		};
		const gateway = httpApiKeyGateway(BASE_URL, signedIn, send);

		const expectedResult =
			"[FailedApiKeyRequest] The request about the API keys did not complete, Reason: 'Failed to fetch'";

		const result = await rejectionOf(gateway.listKeys());

		expect(result).toHaveProperty("message", expectedResult);
	});

	it("should reject with a key failure when the API does not answer in time", async () => {
		const send: typeof fetch = (_url, init) =>
			new Promise((_resolve, reject) => {
				init?.signal?.addEventListener("abort", () =>
					reject(init.signal?.reason),
				);
			});
		const timeoutMs = 1;
		const gateway = httpApiKeyGateway(BASE_URL, signedIn, send, timeoutMs);

		const expectedResult = FailedApiKeyRequest;

		const result = await rejectionOf(gateway.listKeys());

		expect(result).toBeInstanceOf(expectedResult);
	});

	it("should reject with a key failure when the token does not arrive in time", async () => {
		const { send } = fakeFetch(Response.json({ data: [] }));
		const neverResolves = () => new Promise<string>(() => {});
		const timeoutMs = 1;
		const gateway = httpApiKeyGateway(BASE_URL, neverResolves, send, timeoutMs);

		const expectedResult = FailedApiKeyRequest;

		const result = await rejectionOf(gateway.listKeys());

		expect(result).toBeInstanceOf(expectedResult);
	});

	it("should send no request when nobody is signed in", async () => {
		const { requests, send } = fakeFetch(Response.json({ data: [] }));
		const gateway = httpApiKeyGateway(BASE_URL, async () => null, send);

		const expectedResult: unknown[] = [];

		await rejectionOf(gateway.listKeys());
		const result = requests;

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["the list is missing", {}, "data"],
		[
			"a time is not a date",
			{ data: [{ ...KEY_ENTRY, created_at: "soon" }] },
			"created_at",
		],
		["a key has no ID", { data: [{ ...KEY_ENTRY, key_id: 7 }] }, "key_id"],
		["an entry is not an object", { data: [null] }, "object"],
	])("should name the field when %s", async (_condition, answer, field) => {
		const { send } = fakeFetch(Response.json(answer));
		const gateway = httpApiKeyGateway(BASE_URL, signedIn, send);

		const expectedResult = new FailedApiKeyRequest(
			`the answer has no valid ${field}`,
		);

		const result = await rejectionOf(gateway.listKeys());

		expect(result).toEqual(expectedResult);
	});
});
