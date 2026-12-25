import {
	type ApiKeyFailure,
	FailedApiKeyRequest,
} from "../../../lib/apiKeys/errors";
import type { ApiKeyGateway } from "../../../lib/apiKeys/gateway";

/**
 * An {@link ApiKeyGateway} fake where every call rejects with `failure`. Use it
 * to arrange an API that does not answer, or a plan without API calls.
 */
export function alwaysFailingApiKeys(
	failure: ApiKeyFailure = new FailedApiKeyRequest("HTTP status 503"),
): ApiKeyGateway {
	const fail = async () => {
		throw failure;
	};
	return { listKeys: fail, createKey: fail, revokeKey: fail };
}
