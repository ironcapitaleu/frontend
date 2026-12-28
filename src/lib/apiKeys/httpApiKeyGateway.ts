import {
	type ApiKeyFailure,
	DuplicateKeyName,
	ExceededKeyLimit,
	FailedApiKeyRequest,
	MissingApiAccess,
	toApiKeyFailure,
	UnknownApiKey,
} from "./errors";
import type { ApiKey, ApiKeyGateway } from "./gateway";

/**
 * The time after which a request without an answer fails. The dialog for a new key
 * stays open during the request, so a request without a limit locks it.
 */
const REQUEST_TIMEOUT_MS = 30_000;

/** The error codes of the API that the port names, and the failure for each. */
const FAILURES_BY_CODE: ReadonlyMap<unknown, () => ApiKeyFailure> = new Map([
	["api_key_limit_reached", () => new ExceededKeyLimit()],
	["api_key_name_taken", () => new DuplicateKeyName()],
	["api_key_not_found", () => new UnknownApiKey()],
	["plan_required", () => new MissingApiAccess()],
]);

/**
 * The real {@link ApiKeyGateway}. It calls the routes under
 * `/v1/account/api-keys` of the Arkadic API at `baseUrl`, with the access token
 * of the signed-in user.
 *
 * The API does not send how many active keys an account can hold, so `maxActive`
 * is `null`.
 *
 * @param baseUrl - The address of the API, without a slash at the end.
 * @param accessToken - Resolves the access token, or `null` when nobody is signed in.
 * @param send - The `fetch` to call the API with. A test passes a fake one.
 * @param timeoutMs - The time limit of one request, with the read of the token.
 */
export function httpApiKeyGateway(
	baseUrl: string,
	accessToken: () => Promise<string | null>,
	send: typeof fetch = (input, init) => fetch(input, init),
	timeoutMs = REQUEST_TIMEOUT_MS,
): ApiKeyGateway {
	const request = async (
		method: "GET" | "POST",
		path = "",
		body?: unknown,
	): Promise<Response> => {
		const signal = AbortSignal.timeout(timeoutMs);
		const token = await Promise.race([accessToken(), abortOf(signal)]);
		if (token === null) throw new FailedApiKeyRequest("nobody is signed in");
		const headers: Record<string, string> = {
			Authorization: `Bearer ${token}`,
		};
		if (body !== undefined) headers["Content-Type"] = "application/json";
		const response = await send(`${baseUrl}/v1/account/api-keys${path}`, {
			method,
			headers,
			body: body === undefined ? undefined : JSON.stringify(body),
			signal,
		});
		if (!response.ok) throw await failureOf(response);
		return response;
	};

	return {
		listKeys: () =>
			asKeyFailure(async () => {
				const response = await request("GET");
				const { data } = readObject(await response.json());
				if (!Array.isArray(data)) throw unexpected("data");
				return { keys: data.map(toApiKey), maxActive: null };
			}),
		createKey: (name) =>
			asKeyFailure(async () => {
				const response = await request("POST", "", { name: name.value });
				const created = readObject(readObject(await response.json()).data);
				return {
					name: readText(created, "name"),
					secret: readText(created, "key"),
					mcpUrl: `${baseUrl}/mcp`,
				};
			}),
		revokeKey: (id) =>
			asKeyFailure(async () => {
				await request("POST", `/${encodeURIComponent(id)}/revoke`);
			}),
	};
}

/** Rejects with the reason of `signal` when it aborts. */
function abortOf(signal: AbortSignal): Promise<never> {
	return new Promise((_resolve, reject) => {
		signal.addEventListener("abort", () => reject(signal.reason), {
			once: true,
		});
	});
}

/** Runs `step`, and turns an error it throws into an {@link ApiKeyFailure}. */
async function asKeyFailure<T>(step: () => Promise<T>): Promise<T> {
	try {
		return await step();
	} catch (error) {
		throw toApiKeyFailure(error);
	}
}

/** Returns the failure that the error answer `response` of the API stands for. */
async function failureOf(response: Response): Promise<ApiKeyFailure> {
	const problem: unknown = await response.json().catch(() => null);
	const code =
		typeof problem === "object" && problem !== null && "code" in problem
			? problem.code
			: null;
	return (
		FAILURES_BY_CODE.get(code)?.() ??
		new FailedApiKeyRequest(`HTTP status ${response.status}`)
	);
}

function toApiKey(entry: unknown): ApiKey {
	const key = readObject(entry);
	return {
		id: readText(key, "key_id"),
		name: readText(key, "name"),
		prefix: readText(key, "display_prefix"),
		createdAt: readTime(key, "created_at"),
		lastUsedAt: readTimeOrNull(key, "last_used_at"),
		revokedAt: readTimeOrNull(key, "revoked_at"),
	};
}

function readObject(value: unknown): Record<string, unknown> {
	if (typeof value !== "object" || value === null) throw unexpected("object");
	return value as Record<string, unknown>;
}

function readText(object: Record<string, unknown>, field: string): string {
	const value = object[field];
	if (typeof value !== "string") throw unexpected(field);
	return value;
}

function readTime(object: Record<string, unknown>, field: string): Date {
	const time = new Date(readText(object, field));
	if (Number.isNaN(time.getTime())) throw unexpected(field);
	return time;
}

function readTimeOrNull(
	object: Record<string, unknown>,
	field: string,
): Date | null {
	return object[field] === null ? null : readTime(object, field);
}

/** The reason names the field and never its value, which can be a full key. */
function unexpected(field: string): FailedApiKeyRequest {
	return new FailedApiKeyRequest(`the answer has no valid ${field}`);
}
