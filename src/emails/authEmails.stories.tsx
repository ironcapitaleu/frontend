import type { ReactElement } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { render } from "@react-email/render";
import { expect, waitFor, within } from "storybook/test";

import {
	ChangeEmailEmail,
	ConfirmSignUpEmail,
	EmailChangedEmail,
	MagicLinkEmail,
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

const STORYBOOK_EXAMPLE_URL =
	"https://arkadic.com/auth/confirm?token_hash=example&type=email";
const STORYBOOK_EXAMPLE_CODE = "482913";

/**
 * Each story renders an email to HTML and shows it in a frame, as an email app
 * shows it. The pictures come from `public/email/`. The code, the
 * sign-in link, and the address are examples, where the exported file holds the
 * Supabase template variables.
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

/** The email that Supabase sends to an address with no account yet. */
export const ConfirmSignUp: Story = {
	loaders: [
		loadEmail(
			"Confirm sign-up email",
			<ConfirmSignUpEmail
				code={STORYBOOK_EXAMPLE_CODE}
				actionUrl={STORYBOOK_EXAMPLE_URL}
				assetOrigin=""
			/>,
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
			).toBe("Create my account"),
		);
	},
};

/** The email that Supabase sends to an address that has an account. */
export const MagicLink: Story = {
	loaders: [
		loadEmail(
			"Magic link email",
			<MagicLinkEmail
				code={STORYBOOK_EXAMPLE_CODE}
				actionUrl={STORYBOOK_EXAMPLE_URL}
				assetOrigin=""
			/>,
		),
	],
};

/** The email with the code that Supabase sends to the new address of an account. */
export const ChangeEmail: Story = {
	loaders: [
		loadEmail(
			"Change email",
			<ChangeEmailEmail code={STORYBOOK_EXAMPLE_CODE} assetOrigin="" />,
		),
	],
};

/** The notice that Supabase sends to the old address after a change. */
export const EmailChanged: Story = {
	loaders: [
		loadEmail(
			"Email changed notice",
			<EmailChangedEmail newEmail="ada.new@example.com" assetOrigin="" />,
		),
	],
};

/** The notice with a long address, which wraps on a phone. */
export const EmailChangedLongAddress: Story = {
	globals: { viewport: { value: "mobile1" } },
	loaders: [
		loadEmail(
			"Email changed notice with a long address",
			<EmailChangedEmail
				newEmail="firstname.lastname@subsidiary.of.a.long.company.example.com"
				assetOrigin=""
			/>,
		),
	],
	play: async ({ canvasElement }) => {
		const expectedResult = true;

		const frame = within(canvasElement).getByTitle<HTMLIFrameElement>(
			"Email changed notice with a long address",
		);

		await waitFor(() => {
			const page = frame.contentDocument?.documentElement;
			const result =
				page?.querySelector("h1") != null &&
				page.scrollWidth <= page.clientWidth;
			expect(result).toBe(expectedResult);
		});
	},
};
