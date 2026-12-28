import { AuthFailure } from "../auth/errors";

/**
 * Error indicating that a request about the API calls did not complete, for
 * example because the backend did not answer, or because the sign-in expired. If there is
 * no reason and the cause is an {@link AuthFailure}, the message ends with the
 * message of the cause.
 */
export class FailedUsageRequest extends Error {
	/**
	 * @param reason The detail of the failure, such as `HTTP status 503`.
	 * @param cause The error that the request threw, kept as `cause` for its stack.
	 */
	constructor(reason: string | null = null, cause?: unknown) {
		const text =
			"[FailedUsageRequest] The request about the API calls did not complete";
		const detail = reason
			? `, Reason: '${reason}'`
			: cause instanceof AuthFailure
				? `, Caused by: ${cause.message}`
				: "";
		super(`${text}${detail}`, cause === undefined ? undefined : { cause });
		this.name = "FailedUsageRequest";
	}
}
