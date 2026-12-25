/**
 * Error indicating that the backend deleted nothing. The account, its keys, its saved
 * items, and its plan are as before.
 */
export class FailedAccountDeletion extends Error {
	/**
	 * @param reason The reason that the backend gives, such as `The plan did not end`.
	 * An HTTP status alone does not prove that nothing changed.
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
