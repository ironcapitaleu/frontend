import {
	DuplicateKeyName,
	ExceededKeyLimit,
	UnknownApiKey,
} from "../../../lib/apiKeys/errors";
import type { ApiKey, ApiKeyGateway } from "../../../lib/apiKeys/gateway";
import { isSameKeyName } from "../../../lib/apiKeys/sameKeyName";
import { fakeActiveKey, fakeRevokedKey } from "./keys";

/** The full key that {@link inMemoryApiKeys} returns. It is no real key. */
export const FAKE_SECRET = "ak_live_SAMPLE-this-is-not-a-real-key";

/** The address of the MCP server that {@link inMemoryApiKeys} returns. It is made up. */
export const FAKE_MCP_URL = "https://api.example.com/mcp";

/**
 * An {@link ApiKeyGateway} fake that holds `keys` in memory, so a created key
 * joins the list and a revoked key stays in it. Use it to arrange an account
 * that manages its keys.
 */
export function inMemoryApiKeys(
	keys: readonly ApiKey[] = [fakeActiveKey, fakeRevokedKey],
	maxActive: number | null = null,
): ApiKeyGateway {
	let held = keys;
	let createdCount = 0;
	return {
		listKeys: async () => ({ keys: held, maxActive }),
		createKey: async (name) => {
			const active = held.filter((key) => key.revokedAt === null);
			if (maxActive !== null && active.length >= maxActive) {
				throw new ExceededKeyLimit();
			}
			if (active.some((key) => isSameKeyName(key.name, name.value))) {
				throw new DuplicateKeyName();
			}
			createdCount += 1;
			const created: ApiKey = {
				id: `created-key-${createdCount}`,
				name: name.value,
				prefix: "ak_live_SAMP",
				createdAt: new Date("2026-12-24T12:00:00Z"),
				lastUsedAt: null,
				revokedAt: null,
			};
			held = [created, ...held];
			return { name: name.value, secret: FAKE_SECRET, mcpUrl: FAKE_MCP_URL };
		},
		revokeKey: async (id) => {
			if (!held.some((key) => key.id === id)) throw new UnknownApiKey();
			const revokedAt = new Date("2026-12-24T12:00:00Z");
			held = held.map((key) => (key.id === id ? { ...key, revokedAt } : key));
		},
	};
}
