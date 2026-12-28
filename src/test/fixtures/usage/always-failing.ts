import { FailedUsageRequest } from "../../../lib/usage/errors";
import type { UsageGateway } from "../../../lib/usage/gateway";

/** A {@link UsageGateway} fake where every call rejects. */
export function alwaysFailingUsage(): UsageGateway {
	return {
		readUsage: async () => {
			throw new FailedUsageRequest("HTTP status 503");
		},
	};
}
