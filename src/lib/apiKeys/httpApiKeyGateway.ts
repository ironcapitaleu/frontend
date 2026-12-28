import {
	type AccountApi,
	readList,
	readObject,
	readText,
	readTime,
	requestAccountApi,
} from "../api/accountApi";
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
	send?: typeof fetch,
	timeoutMs?: number,
): ApiKeyGateway {
	const api: AccountApi = { baseUrl, accessToken, send, timeoutMs };
	const request = async (
		method: "GET" | "POST",
		path = "",
		body?: unknown,
	): Promise<Response> => {
		const response = await requestAccountApi(
			api,
			method,
			`/api-keys${path}`,
			body,
		);
		if (!response.ok) throw await failureOf(response);
		return response;
	};

	return {
		listKeys: () =>
			asKeyFailure(async () => {
				const response = await request("GET");
				const data = readList(readObject(await response.json()), "data");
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

function readTimeOrNull(
	object: Record<string, unknown>,
	field: string,
): Date | null {
	return object[field] === null ? null : readTime(object, field);
}
