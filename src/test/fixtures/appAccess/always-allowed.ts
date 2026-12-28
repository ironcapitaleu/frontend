import type { AppAccessGateway } from "../../../lib/appAccess/gateway";
import { alwaysOpenAppAccess, fakeAccessRequest } from "./always-open";

/** An {@link AppAccessGateway} fake where the user allowed the app before. */
export function alwaysAllowedAppAccess(): AppAccessGateway {
	return {
		...alwaysOpenAppAccess(),
		readRequest: async () => ({
			status: "allowed",
			returnTo: fakeAccessRequest.returnAddress,
		}),
	};
}
