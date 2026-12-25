/**
 * Error indicating that the backend did not delete the account. The account, its
 * keys, its saved items, and its plan are as before.
 */
export class FailedAccountDeletion extends Error {
	/**
	 * @param reason The detail of the failure, such as `HTTP status 503`.
	 * @param cause The error that the request threw, kept as `cause` for its stack.
	 */
	constructor(reason: string | null = null, cause?: unknown) {
		const text = "[FailedAccountDeletion] The account was not deleted";
		super(
			reason ? `${text}, Reason: '${reason}'` : text,
			cause === undefined ? undefined : { cause },
		);
		this.name = "FailedAccountDeletion";
	}
}
