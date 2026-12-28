import type { ItemName } from "../domain/itemName";
import type {
	ApiKeyFailure,
	DuplicateKeyName,
	ExceededKeyLimit,
	MissingApiAccess,
	UnknownApiKey,
} from "./errors";

/** An API key of the account, without the secret. */
export interface ApiKey {
	id: string;
	name: string;
	/** The first characters of the key, which let the holder recognize it. */
	prefix: string;
	createdAt: Date;
	/** The last call with the key, or `null` if there was none. It can be an hour late. */
	lastUsedAt: Date | null;
	/** When the holder revoked the key, or `null` while the key is active. */
	revokedAt: Date | null;
}

/** A key at the moment of its creation, the only time the full key is known. */
export interface CreatedApiKey {
	name: string;
	/** The full key. Show it once, and never store or log it. */
	secret: string;
	/** The address of the MCP server that accepts the key. */
	mcpUrl: string;
}

/** The keys of the account. */
export interface ApiKeyList {
	/** The active and the revoked keys, the newest first. */
	keys: readonly ApiKey[];
	/**
	 * How many active keys the account can hold, or `null` if the backend does
	 * not say. The backend sends the number.
	 */
	maxActive: number | null;
}

/**
 * The app's port for the API keys of the signed-in account, in the app's own
 * vocabulary.
 *
 * Every method rejects with an {@link ApiKeyFailure}. {@link MissingApiAccess}
 * says that the plan has no API calls.
 */
export interface ApiKeyGateway {
	/** Resolves the keys of the account. */
	listKeys(): Promise<ApiKeyList>;
	/**
	 * Creates an active key with the name `name`. Rejects with
	 * {@link DuplicateKeyName} when another active key has the name, where upper
	 * and lower case and spaces at the ends make no difference. Rejects with
	 * {@link ExceededKeyLimit} when the account can hold no more active keys.
	 */
	createKey(name: ItemName): Promise<CreatedApiKey>;
	/**
	 * Revokes the key `id` for good. The API can accept the key for 60 more
	 * seconds. Rejects with {@link UnknownApiKey} when the account has no key with
	 * this ID.
	 */
	revokeKey(id: string): Promise<void>;
}
