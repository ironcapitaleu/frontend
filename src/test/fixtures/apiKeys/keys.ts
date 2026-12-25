import type { ApiKey } from "../../../lib/apiKeys/gateway";

/** An active key that was used. */
export const fakeActiveKey: ApiKey = {
	id: "key-2",
	name: "Data export",
	prefix: "ak_live_7f3a",
	createdAt: new Date("2026-11-02T09:00:00Z"),
	lastUsedAt: new Date("2026-12-24T08:00:00Z"),
	revokedAt: null,
};

/** A revoked key that nobody used. */
export const fakeRevokedKey: ApiKey = {
	id: "key-1",
	name: "First test",
	prefix: "ak_live_90da",
	createdAt: new Date("2026-10-01T09:00:00Z"),
	lastUsedAt: null,
	revokedAt: new Date("2026-10-05T09:00:00Z"),
};
