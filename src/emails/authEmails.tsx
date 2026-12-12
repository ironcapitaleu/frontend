import type { ReactElement } from "react";
import { render } from "@react-email/render";

import { EmailFrame } from "./EmailFrame";

/** The template variable that Supabase Auth replaces with the 6-digit sign-in code. */
export const SUPABASE_SIGN_IN_CODE = "{{ .Token }}";

/**
 * The link of each sign-in email: the confirm page of the app, with the token hash.
 *
 * The page checks the hash only after a click, so a mail scanner that opens the
 * link uses up nothing.
 */
export const SUPABASE_SIGN_IN_LINK =
	"{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email";

/** The origin that serves the pictures and the font of a sent email. */
export const PRODUCTION_ASSET_ORIGIN = "https://arkadic.com";

/** The props of each auth email. */
export interface AuthEmailProps {
	/** The sign-in code. Defaults to the Supabase template variable. */
	readonly code?: string;
	/** The address the button opens. Defaults to the Supabase template variable. */
	readonly actionUrl?: string;
	/** The origin that serves the email pictures. Defaults to the production site. */
	readonly assetOrigin?: string;
}

/** The email that Supabase sends to an address with no account yet. */
export const ConfirmSignUpEmail = ({
	code = SUPABASE_SIGN_IN_CODE,
	actionUrl = SUPABASE_SIGN_IN_LINK,
	assetOrigin = PRODUCTION_ASSET_ORIGIN,
}: AuthEmailProps): ReactElement => (
	<EmailFrame
		title="Welcome to Arkadic"
		preview="Your code to finish creating your Arkadic account."
		body="Enter this code on the sign-in page to finish creating your account, or use the button on this device."
		code={code}
		actionLabel="Create my account"
		actionUrl={actionUrl}
		note="The code and the link work for one hour and only once. If you did not sign up, ignore this email."
		assetOrigin={assetOrigin}
	/>
);

/** The email that Supabase sends to an address that has an account. */
export const MagicLinkEmail = ({
	code = SUPABASE_SIGN_IN_CODE,
	actionUrl = SUPABASE_SIGN_IN_LINK,
	assetOrigin = PRODUCTION_ASSET_ORIGIN,
}: AuthEmailProps): ReactElement => (
	<EmailFrame
		title="Sign in to Arkadic"
		preview="Your sign-in code for Arkadic."
		body="Enter this code on the sign-in page, or use the button on this device. You need no password."
		code={code}
		actionLabel="Sign in"
		actionUrl={actionUrl}
		note="The code and the link work for one hour and only once. If you did not ask for this, ignore this email."
		assetOrigin={assetOrigin}
	/>
);

/** One auth email, as the Supabase dashboard takes it. */
export interface AuthEmailTemplate {
	/** The name of the exported HTML file. */
	readonly fileName: string;
	/** The subject line to enter in the Supabase dashboard. */
	readonly subject: string;
	/** The title of the email, in its heading. */
	readonly title: string;
	/** The email, with the Supabase template variables in its code and its link. */
	readonly element: ReactElement;
}

/**
 * The auth emails of Supabase that the app sends, in the order of the dashboard.
 *
 * The app signs in with `signInWithOtp` only. Supabase sends the confirm sign-up
 * template to a new address and the magic link template to a known one.
 */
export const AUTH_EMAILS: readonly AuthEmailTemplate[] = [
	{
		fileName: "confirm-sign-up.html",
		subject: "Your Arkadic sign-in code",
		title: "Welcome to Arkadic",
		element: <ConfirmSignUpEmail />,
	},
	{
		fileName: "magic-link.html",
		subject: "Your Arkadic sign-in code",
		title: "Sign in to Arkadic",
		element: <MagicLinkEmail />,
	},
];

/** One rendered email: the file name and the HTML to paste into the Supabase dashboard. */
export interface RenderedEmail {
	readonly fileName: string;
	readonly subject: string;
	readonly html: string;
}

/**
 * Renders each auth email to the HTML that the Supabase dashboard takes.
 *
 * @returns One entry per email of {@link AUTH_EMAILS}, in the same order.
 */
export const renderAuthEmails = async (): Promise<RenderedEmail[]> =>
	Promise.all(
		AUTH_EMAILS.map(async ({ fileName, subject, element }) => ({
			fileName,
			subject,
			html: await render(element),
		})),
	);
