import { FailedAccountDeletion } from "../../../lib/account/errors";
import type { AccountGateway } from "../../../lib/account/gateway";

/**
 * An {@link AccountGateway} fake where every deletion rejects with `error`. Pass an
 * error of another class to arrange an unknown result.
 */
export function alwaysFailingAccount(
	error: Error = new FailedAccountDeletion("The plan did not end"),
): AccountGateway {
	return {
		deleteAccount: async () => {
			throw error;
		},
	};
}
