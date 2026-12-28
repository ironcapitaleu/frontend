import { FailedAccessCall } from "../../../lib/appAccess/errors";
import type { AppAccessGateway } from "../../../lib/appAccess/gateway";
import { FailedAuthRequest } from "../../../lib/auth/errors";

/**
 * An {@link AppAccessGateway} fake where every call rejects with `failure`. Use it to
 * arrange a missing network, a closed request, or an address that the site does not open.
 */
export function alwaysFailingAppAccess(
	failure: Error = new FailedAccessCall(new FailedAuthRequest()),
): AppAccessGateway {
	const fail = async () => {
		throw failure;
	};
	return { readRequest: fail, allow: fail, refuse: fail };
}
