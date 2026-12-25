import type { AccountGateway } from "../../../lib/account/gateway";

/** An {@link AccountGateway} fake where every deletion works. */
export function alwaysDeletingAccount(): AccountGateway {
	return { deleteAccount: async () => {} };
}
