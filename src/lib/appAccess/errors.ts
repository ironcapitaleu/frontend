import type { AuthFailure } from "../auth/errors";

/** Error indicating that no open access request has the given ID, for example because it expired or got its answer. */
export class MissingAccessRequest extends Error {
	constructor() {
		super("[MissingAccessRequest] No open access request has this ID");
		this.name = "MissingAccessRequest";
	}
}

/** Error indicating that a call about an access request did not complete, for example without a network. */
export class FailedAccessCall extends Error {
	constructor(cause: AuthFailure) {
		super(
			`[FailedAccessCall] The call about the access request did not complete, Caused by: ${cause.message}`,
			{ cause },
		);
		this.name = "FailedAccessCall";
	}
}
