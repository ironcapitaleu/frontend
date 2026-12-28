import type {
	AuthError,
	AuthOAuthConsentResponse,
	OAuthAuthorizationDetails,
	OAuthRedirect,
} from "@supabase/supabase-js";

import { toAuthFailure } from "../auth/mappers";
import { supabase } from "../supabase";
import { AppAddress } from "./appAddress";
import { FailedAccessCall, MissingAccessRequest } from "./errors";
import type { AccessRequestAnswer, AppAccessGateway } from "./gateway";

/** The codes of Supabase for an unknown or expired request, and for a used one. */
const CLOSED_CODES = ["oauth_authorization_not_found", "validation_failed"];

/** Without this option, Supabase opens the address of the app before the site can check it. */
const NO_REDIRECT = { skipBrowserRedirect: true };

/** The real {@link AppAccessGateway}. It calls the OAuth server of Supabase Auth. */
export function supabaseAppAccessGateway(): AppAccessGateway {
	return {
		readRequest: async (id) =>
			toAnswer(dataOf(await supabase.auth.oauth.getAuthorizationDetails(id))),
		allow: async (id) =>
			toAddress(
				await supabase.auth.oauth.approveAuthorization(id, NO_REDIRECT),
			),
		refuse: async (id) =>
			toAddress(await supabase.auth.oauth.denyAuthorization(id, NO_REDIRECT)),
	};
}

function dataOf<T>(
	answer: { data: T; error: null } | { data: null; error: AuthError },
): T {
	if (answer.error === null) return answer.data;
	throw CLOSED_CODES.includes(`${answer.error.code}`)
		? new MissingAccessRequest()
		: new FailedAccessCall(toAuthFailure(answer.error));
}

/** An answer without details means that the user allowed the app before. */
function toAnswer(
	data: OAuthAuthorizationDetails | OAuthRedirect,
): AccessRequestAnswer {
	if (!("authorization_id" in data)) {
		return { status: "allowed", returnTo: AppAddress.parse(data.redirect_url) };
	}
	return {
		status: "open",
		request: {
			appName: toAppName(data.client.name),
			returnAddress: AppAddress.parse(data.redirect_uri),
		},
	};
}

function toAddress(answer: AuthOAuthConsentResponse): AppAddress {
	return AppAddress.parse(dataOf(answer).redirect_url);
}

/** Removes the characters that are invisible or change the direction of the text around the name. */
function toAppName(name: string | undefined): string | null {
	return name?.replace(/\p{C}/gu, "").trim() || null;
}
