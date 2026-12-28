import { AuthFailure } from "../auth/errors";

/**
 * Base class for the errors that an `ApiKeyGateway` rejects with. Subclasses
 * supply their bracketed name, a description, and an optional reason. If there
 * is no reason and the cause is an {@link AuthFailure}, the message ends with
 * the message of the cause.
 */
export abstract class ApiKeyFailure extends Error {
	protected constructor(
		name: string,
		description: string,
		reason: string | null = null,
		cause?: unknown,
	) {
		const detail = reason
			? `, Reason: '${reason}'`
			: cause instanceof AuthFailure
				? `, Caused by: ${cause.message}`
				: "";
		super(
			`[${name}] ${description}${detail}`,
			cause === undefined ? undefined : { cause },
		);
		this.name = name;
	}
}

/**
 * Error indicating that a request about the API keys did not complete, for
 * example because the API did not answer, or because the sign-in expired.
 */
export class FailedApiKeyRequest extends ApiKeyFailure {
	/**
	 * @param reason The detail of the failure, such as `HTTP status 503`.
	 * @param cause The error that the request threw, kept as `cause`.
	 */
	constructor(reason: string | null = null, cause?: unknown) {
		super(
			"FailedApiKeyRequest",
			"The request about the API keys did not complete",
			reason,
			cause,
		);
	}
}

/** Error indicating that the plan of the account has no API calls. */
export class MissingApiAccess extends ApiKeyFailure {
	constructor() {
		super("MissingApiAccess", "The plan of the account has no API calls");
	}
}

/** Error indicating that the account holds as many active keys as it can. */
export class ExceededKeyLimit extends ApiKeyFailure {
	constructor() {
		super("ExceededKeyLimit", "The account can hold no more active API keys");
	}
}

/** Error indicating that another active key of the account has the name. */
export class DuplicateKeyName extends ApiKeyFailure {
	constructor() {
		super("DuplicateKeyName", "Another active API key has this name");
	}
}

/** Error indicating that the account has no key with the given ID. */
export class UnknownApiKey extends ApiKeyFailure {
	constructor() {
		super("UnknownApiKey", "The account has no API key with this ID");
	}
}

/** Returns `error` as an {@link ApiKeyFailure}, and wraps any other value. */
export function toApiKeyFailure(error: unknown): ApiKeyFailure {
	if (error instanceof ApiKeyFailure) return error;
	if (error instanceof AuthFailure) return new FailedApiKeyRequest(null, error);
	return new FailedApiKeyRequest(
		error instanceof Error ? error.message : null,
		error,
	);
}
