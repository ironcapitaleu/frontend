/**
 * Error indicating that no step of the deletion of the account took effect. The
 * account, its keys, its saved items, and its plan are as before.
 */
export class FailedAccountDeletion extends Error {
	/**
	 * @param reason The reason that the backend gives, such as `The service is in maintenance`.
	 * An HTTP status alone does not prove that nothing changed.
	 */
	constructor(reason: string | null = null) {
		const text = "[FailedAccountDeletion] The account was not deleted";
		super(reason ? `${text}, Reason: '${reason}'` : text);
		this.name = "FailedAccountDeletion";
	}
}
