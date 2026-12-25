import type { FailedAccountDeletion } from "./errors";

/** The app's port for the signed-in account as a whole, in the app's own vocabulary. */
export interface AccountGateway {
	/**
	 * Deletes the account for good, with its saved items. Its API keys stop working
	 * within 60 seconds, a paid plan ends at once, and every device is signed out.
	 *
	 * Rejects with a {@link FailedAccountDeletion} only if nothing changed, so the
	 * backend deletes everything or nothing. Any other rejection, such as a lost
	 * connection, says nothing about the result. A second call for an account that is
	 * already gone resolves.
	 */
	deleteAccount(): Promise<void>;
}
