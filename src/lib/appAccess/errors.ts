import type { AuthFailure } from "../auth/errors";

/** Error indicating that no open access request has the given ID, for example because it expired or got its answer. */
export class MissingAccessRequest extends Error {
	constructor() {
		super("[MissingAccessRequest] No open access request has this ID");
		this.name = "MissingAccessRequest";
	}
}

/** Error indicating that a call about an access request did not complete, for example without a network, or because the OAuth server is off. */
export class FailedAccessCall extends Error {
	/** Whether the service gave no usable answer, for example without a network. Only then does the page offer a retry. */
	readonly isUnreachable: boolean;

	constructor(cause: AuthFailure) {
		super(
			`[FailedAccessCall] The call about the access request did not complete, Caused by: ${cause.message}`,
			{ cause },
		);
		this.name = "FailedAccessCall";
		this.isUnreachable = cause.reason === null;
	}
}
