import type { ReactElement } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { render } from "@react-email/render";
import { expect, waitFor, within } from "storybook/test";

import {
	ConfirmSignUpEmail,
	MagicLinkEmail,
	ResetPasswordEmail,
} from "./authEmails";

/** The rendered HTML of one email, as an email app receives it. */
interface EmailPreviewProps {
	readonly title: string;
	readonly html: string;
}

const EmailPreview = ({ title, html }: EmailPreviewProps): ReactElement => (
	<iframe
		title={title}
		srcDoc={html}
		className="h-[640px] w-full max-w-[560px] rounded-md border-0"
	/>
);

const STORYBOOK_EXAMPLE_URL = "https://arkadic.com/auth/confirm?token=example";

/**
 * Each story renders an email to HTML and shows it in a frame, as an email app
 * shows it. The pictures come from `public/email/`. The button opens an example
 * address, where the exported file holds the Supabase template variable.
 */
const meta: Meta<typeof EmailPreview> = {
	title: "Emails/Auth",
	component: EmailPreview,
	tags: ["autodocs"],
	parameters: { layout: "padded" },
	render: (_args, { loaded }) => (
		<EmailPreview title={loaded.title} html={loaded.html} />
	),
};

export default meta;
type Story = StoryObj<typeof meta>;

const loadEmail = (title: string, element: ReactElement) => async () => ({
	title,
	html: await render(element),
});

/** The email that confirms the address of a new account. */
export const ConfirmSignUp: Story = {
	loaders: [
		loadEmail(
			"Confirm sign-up email",
			<ConfirmSignUpEmail actionUrl={STORYBOOK_EXAMPLE_URL} assetOrigin="" />,
		),
	],
	play: async ({ canvasElement }) => {
		const frame = within(canvasElement).getByTitle<HTMLIFrameElement>(
			"Confirm sign-up email",
		);
		await waitFor(() =>
			expect(
				frame.contentDocument?.querySelector(
					`a[href="${STORYBOOK_EXAMPLE_URL}"]`,
				)?.textContent,
			).toBe("Confirm email"),
		);
	},
};

/** The email that signs a person in without a password. */
export const MagicLink: Story = {
	loaders: [
		loadEmail(
			"Magic link email",
			<MagicLinkEmail actionUrl={STORYBOOK_EXAMPLE_URL} assetOrigin="" />,
		),
	],
};

/** The email that opens the form for a new password. */
export const ResetPassword: Story = {
	loaders: [
		loadEmail(
			"Reset password email",
			<ResetPasswordEmail actionUrl={STORYBOOK_EXAMPLE_URL} assetOrigin="" />,
		),
	],
};
