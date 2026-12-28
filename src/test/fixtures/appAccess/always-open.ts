import { AppAddress } from "../../../lib/appAccess/appAddress";
import type {
	AccessRequest,
	AppAccessGateway,
} from "../../../lib/appAccess/gateway";

/** The access request of Claude on the web. */
export const fakeAccessRequest: AccessRequest = {
	appName: "Claude",
	returnAddress: AppAddress.parse("https://claude.ai/api/mcp/auth_callback"),
};

/**
 * An {@link AppAccessGateway} fake where `request` waits for an answer and takes every
 * answer. The addresses carry `code=sample` or `error=access_denied`.
 */
export function alwaysOpenAppAccess(
	request: AccessRequest = fakeAccessRequest,
): AppAccessGateway {
	const address = request.returnAddress.value;
	return {
		readRequest: async () => ({ status: "open", request }),
		allow: async () => AppAddress.parse(`${address}?code=sample`),
		refuse: async () => AppAddress.parse(`${address}?error=access_denied`),
	};
}
