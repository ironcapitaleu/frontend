/**
 * Error indicating that a request about the API calls did not complete, for
 * example because the backend did not answer, or because the sign-in expired.
 */
export class FailedUsageRequest extends Error {
	/**
	 * @param reason The detail of the failure, such as `HTTP status 503`.
	 * @param cause The error that the request threw, kept as `cause` for its stack.
	 */
	constructor(reason: string | null = null, cause?: unknown) {
		const text =
			"[FailedUsageRequest] The request about the API calls did not complete";
		super(
			reason ? `${text}, Reason: '${reason}'` : text,
			cause === undefined ? undefined : { cause },
		);
		this.name = "FailedUsageRequest";
	}
}
