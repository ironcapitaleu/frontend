/** The site or IndexNow did not answer a request, or answered with an error status. */
export class FailedNoticeRequest extends Error {
	/**
	 * @param {string} url The address of the request.
	 * @param {string} reason The HTTP status or the network error.
	 */
	constructor(url, reason) {
		super(
			`[FailedNoticeRequest] The request to '${url}' failed, Reason: '${reason}'`,
		);
		this.name = "FailedNoticeRequest";
	}
}
