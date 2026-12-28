import type { AppAddress } from "./appAddress";
import type { FailedAccessCall, MissingAccessRequest } from "./errors";

/** An app that asks for access to the account. Everything here comes from the app itself. */
export interface AccessRequest {
	/** The name that the app gave itself, or `null` if it gave none. */
	appName: string | null;
	/** Where the user goes after the answer. This address receives the access. */
	returnAddress: AppAddress;
}

/** What the auth service says about a request: it waits for an answer, or an earlier consent answered it. */
export type AccessRequestAnswer =
	| { status: "open"; request: AccessRequest }
	| { status: "allowed"; returnTo: AppAddress };

/**
 * The app's port for the requests of other apps, such as Claude, for access to the
 * account of the signed-in user.
 *
 * Every method rejects with a {@link MissingAccessRequest} if the request is unknown,
 * expired, or already has its answer. It rejects with an `InvalidAppAddress` if the
 * site does not open the address of the app, and with a {@link FailedAccessCall} on any
 * other failure. No method navigates.
 */
export interface AppAccessGateway {
	/**
	 * Reads the request `id`. If the user allowed the app before, the read itself
	 * allows the request, and a second read finds it used.
	 */
	readRequest(id: string): Promise<AccessRequestAnswer>;
	/** Allows the request `id`. Resolves the address that hands the access to the app. */
	allow(id: string): Promise<AppAddress>;
	/** Refuses the request `id`. Resolves the address that tells the app. */
	refuse(id: string): Promise<AppAddress>;
}

/** Returns `value` if it has the form of a request ID, or `null`. The ID becomes a part of a URL. */
export function parseRequestId(value: string | null): string | null {
	return value !== null && /^[\w-]{1,128}$/.test(value) ? value : null;
}
