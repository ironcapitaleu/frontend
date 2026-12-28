import { FailedSavedItemsRequest } from "../../../lib/savedItems/errors";
import type { SavedItemsGateway } from "../../../lib/savedItems/gateway";

/**
 * A {@link SavedItemsGateway} fake where every call fails. Use it to arrange a
 * backend that does not answer.
 */
export function alwaysFailingSavedItems(): SavedItemsGateway {
	const fail = async () => {
		throw new FailedSavedItemsRequest("HTTP status 503");
	};
	return {
		listCompanies: fail,
		saveCompany: fail,
		removeCompany: fail,
		listScreens: fail,
		saveScreen: fail,
		renameScreen: fail,
		removeScreen: fail,
	};
}
