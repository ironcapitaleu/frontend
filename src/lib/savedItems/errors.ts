/**
 * Error indicating that a request about the saved items did not complete, for
 * example because the backend did not answer, or because the sign-in expired.
 */
export class FailedSavedItemsRequest extends Error {
	/**
	 * @param reason The detail of the failure, such as `HTTP status 503`.
	 * @param cause The error that the request threw, kept as `cause` for its stack.
	 */
	constructor(reason: string | null = null, cause?: unknown) {
		const description = "The request about the saved items did not complete";
		super(
			reason
				? `[FailedSavedItemsRequest] ${description}, Reason: '${reason}'`
				: `[FailedSavedItemsRequest] ${description}`,
			cause === undefined ? undefined : { cause },
		);
		this.name = "FailedSavedItemsRequest";
	}
}
