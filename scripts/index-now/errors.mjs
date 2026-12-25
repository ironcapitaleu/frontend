/** A request of the notice got no good answer. */
export class FailedNoticeRequest extends Error {
	/**
	 * @param {string} url The address of the request.
	 * @param {number} status The HTTP status of the answer.
	 */
	constructor(url, status) {
		super(
			`[FailedNoticeRequest] The request to '${url}' failed, Reason: 'HTTP ${status}'`,
		);
		this.name = "FailedNoticeRequest";
	}
}
