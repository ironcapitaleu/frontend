import type { FailedAccountDeletion } from "./errors";

/** The app's port for the signed-in account as a whole, in the app's own vocabulary. */
export interface AccountGateway {
	/**
	 * Deletes the account for good, with its saved items. Its API keys stop working
	 * within 60 seconds, a paid plan ends at once, and every device is signed out.
	 *
	 * Rejects with a {@link FailedAccountDeletion} only if the backend says that no step
	 * of the deletion took effect, in this call or in an earlier one. Any other rejection
	 * leaves the result unknown: an answer got lost, or the backend stopped before the
	 * end. A second call then does the steps that are left. It resolves if the account is
	 * already gone.
	 */
	deleteAccount(): Promise<void>;
}
