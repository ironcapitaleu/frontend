import type { ReactElement } from "react";
import { render } from "@react-email/render";

import { EmailFrame } from "./EmailFrame";

/** The template variable that Supabase Auth replaces with the 6-digit code. */
const SUPABASE_CODE = "{{ .Token }}";

/**
 * The link of each sign-in email: the confirm page of the app, with the token hash.
 *
 * The page checks the hash only after a click, so a mail scanner that opens the
 * link uses up nothing.
 */
export const SUPABASE_SIGN_IN_LINK =
	"{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email";

/** The template variable that Supabase Auth replaces with the email of the account. */
const SUPABASE_EMAIL = "{{ .Email }}";

/** The link that starts an email to Arkadic, to report a change that the user did not make. */
const REPORT_LINK =
	"mailto:contact@ironcapital.eu?subject=My%20Arkadic%20email%20was%20changed";

/** The origin that serves the pictures and the font of a sent email. */
export const PRODUCTION_ASSET_ORIGIN = "https://arkadic.com";

/** The props of each sign-in email. */
export interface SignInEmailProps {
	/** The sign-in code. Defaults to the Supabase template variable. */
	readonly code?: string;
	/** The address the button opens. Defaults to the Supabase template variable. */
	readonly actionUrl?: string;
	/** The origin that serves the email pictures. Defaults to the production site. */
	readonly assetOrigin?: string;
}

/** The email that Supabase sends to an address with no account yet. */
export const ConfirmSignUpEmail = ({
	code = SUPABASE_CODE,
	actionUrl = SUPABASE_SIGN_IN_LINK,
	assetOrigin = PRODUCTION_ASSET_ORIGIN,
}: SignInEmailProps): ReactElement => (
	<EmailFrame
		title="Welcome to Arkadic"
		preview="Your code to finish creating your Arkadic account."
		body="Enter this code on the sign-in page to finish creating your account, or use the button on this device."
		code={code}
		action={{ label: "Create my account", url: actionUrl }}
		note="The code and the link work for one hour and only once. If you did not sign up, ignore this email."
		assetOrigin={assetOrigin}
	/>
);

/** The email that Supabase sends to an address that has an account. */
export const MagicLinkEmail = ({
	code = SUPABASE_CODE,
	actionUrl = SUPABASE_SIGN_IN_LINK,
	assetOrigin = PRODUCTION_ASSET_ORIGIN,
}: SignInEmailProps): ReactElement => (
	<EmailFrame
		title="Sign in to Arkadic"
		preview="Your sign-in code for Arkadic."
		body="Enter this code on the sign-in page, or use the button on this device. You need no password."
		code={code}
		action={{ label: "Sign in", url: actionUrl }}
		note="The code and the link work for one hour and only once. If you did not ask for this, ignore this email."
		assetOrigin={assetOrigin}
	/>
);

/** The props of {@link ChangeEmailEmail}. */
export type ChangeEmailEmailProps = Omit<SignInEmailProps, "actionUrl">;

/**
 * The email that Supabase sends to the new address when a user changes the email.
 *
 * It has no button, because the user enters the code in the window that is still open.
 */
export const ChangeEmailEmail = ({
	code = SUPABASE_CODE,
	assetOrigin = PRODUCTION_ASSET_ORIGIN,
}: ChangeEmailEmailProps): ReactElement => (
	<EmailFrame
		title="Confirm your new email"
		preview="Your code to change the email of your Arkadic account."
		body="Enter this code in the window where you asked for the change. Your Arkadic account then uses this address."
		code={code}
		note="The code works for one hour and only once. If you did not ask for this, ignore this email."
		assetOrigin={assetOrigin}
	/>
);

/** The props of {@link EmailChangedEmail}. */
export interface EmailChangedEmailProps {
	/** The new email of the account. Defaults to the Supabase template variable. */
	readonly newEmail?: string;
	/** The origin that serves the email pictures. Defaults to the production site. */
	readonly assetOrigin?: string;
}

/** The notice that Supabase sends to the old address after the email changed. */
export const EmailChangedEmail = ({
	newEmail = SUPABASE_EMAIL,
	assetOrigin = PRODUCTION_ASSET_ORIGIN,
}: EmailChangedEmailProps): ReactElement => (
	<EmailFrame
		title="Your email was changed"
		preview="Your Arkadic account now uses another email."
		body={
			<>
				Your Arkadic account now uses{" "}
				<span style={{ overflowWrap: "anywhere", wordBreak: "break-word" }}>
					{newEmail}
				</span>
				. We send your sign-in codes there.
			</>
		}
		action={{ label: "Report a problem", url: REPORT_LINK }}
		note="If you made this change, you do not need to do anything. If you did not, write to contact@ironcapital.eu now."
		assetOrigin={assetOrigin}
	/>
);

/** One auth email, as the Supabase dashboard takes it. */
export interface AuthEmailTemplate {
	/** The name of the exported HTML file. */
	readonly fileName: string;
	/** The subject line to enter in the Supabase dashboard. */
	readonly subject: string;
	/** The email, with the Supabase template variables in place. */
	readonly element: ReactElement;
}

/**
 * The auth emails of Supabase that the app sends, in the order of the dashboard.
 *
 * The app signs in with `signInWithOtp` only. Supabase sends the confirm sign-up
 * template to a new address and the magic link template to a known one. A change
 * of the email sends the last two: the code to the new address, and the notice to
 * the old one.
 */
export const AUTH_EMAILS: readonly AuthEmailTemplate[] = [
	{
		fileName: "confirm-sign-up.html",
		subject: "Your Arkadic sign-in code",
		element: <ConfirmSignUpEmail />,
	},
	{
		fileName: "magic-link.html",
		subject: "Your Arkadic sign-in code",
		element: <MagicLinkEmail />,
	},
	{
		fileName: "change-email.html",
		subject: "Your code to change your Arkadic email",
		element: <ChangeEmailEmail />,
	},
	{
		fileName: "email-changed.html",
		subject: "Your Arkadic email was changed",
		element: <EmailChangedEmail />,
	},
];

/** One rendered email: the file name, the subject, and the HTML to paste into the Supabase dashboard. */
export type RenderedEmail = Omit<AuthEmailTemplate, "element"> & {
	/** The HTML of the email, with the Supabase template variables in place. */
	readonly html: string;
};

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
