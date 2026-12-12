import type { ReactElement } from "react";
import { render } from "@react-email/render";

import { EmailFrame } from "./EmailFrame";

/**
 * The template variable that Supabase Auth replaces with the link of the email.
 * Confirm sign-up, reset password, and magic link all use it.
 */
export const SUPABASE_CONFIRMATION_URL = "{{ .ConfirmationURL }}";

/** The origin that serves the pictures and the font of a sent email. */
export const PRODUCTION_ASSET_ORIGIN = "https://arkadic.com";

/** The props of each auth email. */
export interface AuthEmailProps {
	/** The address the button opens. Defaults to the Supabase template variable. */
	readonly actionUrl?: string;
	/** The origin that serves the email pictures. Defaults to the production site. */
	readonly assetOrigin?: string;
}

/** The email that confirms the address of a new account. */
export const ConfirmSignUpEmail = ({
	actionUrl = SUPABASE_CONFIRMATION_URL,
	assetOrigin = PRODUCTION_ASSET_ORIGIN,
}: AuthEmailProps): ReactElement => (
	<EmailFrame
		title="Confirm your email"
		preview="Confirm your email address to finish creating your Arkadic account."
		body="Welcome to Arkadic. Confirm your email address to finish creating your account."
		actionLabel="Confirm email"
		actionUrl={actionUrl}
		note="The link works for one hour. If you did not sign up, ignore this email."
		assetOrigin={assetOrigin}
	/>
);

/** The email that opens the form for a new password. */
export const ResetPasswordEmail = ({
	actionUrl = SUPABASE_CONFIRMATION_URL,
	assetOrigin = PRODUCTION_ASSET_ORIGIN,
}: AuthEmailProps): ReactElement => (
	<EmailFrame
		title="Reset your password"
		preview="Choose a new password for your Arkadic account."
		body="Someone asked to reset the password for your Arkadic account. Choose a new password with the button below."
		actionLabel="Choose a new password"
		actionUrl={actionUrl}
		note="The link works for one hour. If you did not ask for this, ignore this email. Your password stays as it is."
		assetOrigin={assetOrigin}
	/>
);

/** The email that signs a person in without a password. */
export const MagicLinkEmail = ({
	actionUrl = SUPABASE_CONFIRMATION_URL,
	assetOrigin = PRODUCTION_ASSET_ORIGIN,
}: AuthEmailProps): ReactElement => (
	<EmailFrame
		title="Sign in to Arkadic"
		preview="Your sign-in link for Arkadic."
		body="Sign in to your Arkadic account with the button below. You need no password."
		actionLabel="Sign in"
		actionUrl={actionUrl}
		note="The link works for one hour and only once. If you did not ask for this, ignore this email."
		assetOrigin={assetOrigin}
	/>
);

/** One auth email, as the Supabase dashboard takes it. */
export interface AuthEmailTemplate {
	/** The name of the exported HTML file. */
	readonly fileName: string;
	/** The subject line to enter in the Supabase dashboard. */
	readonly subject: string;
	/** The email, with the Supabase template variable in its link. */
	readonly element: ReactElement;
}

/** The auth emails of Supabase that the app sends, in the order of the dashboard. */
export const AUTH_EMAILS: readonly AuthEmailTemplate[] = [
	{
		fileName: "confirm-sign-up.html",
		subject: "Confirm your email",
		element: <ConfirmSignUpEmail />,
	},
	{
		fileName: "magic-link.html",
		subject: "Your sign-in link",
		element: <MagicLinkEmail />,
	},
	{
		fileName: "reset-password.html",
		subject: "Reset your password",
		element: <ResetPasswordEmail />,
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
