import type { ReactElement } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";

import { renderEmailSignature } from "./EmailSignature";

/**
 * The background of a Gmail message in a light and in a dark inbox. Fixed colors, not theme
 * tokens: the frame stands for the inbox of the reader, whatever the theme of Storybook.
 */
const INBOX_BACKGROUND = { light: "#FFFFFF", dark: "#1F1F1F" } as const;

/** The rendered signature, as it stands under a message in Gmail. */
interface SignaturePreviewProps {
	readonly html: string;
	/** The inbox of the reader. Defaults to light. */
	readonly inbox?: keyof typeof INBOX_BACKGROUND;
}

const SignaturePreview = ({
	html,
	inbox = "light",
}: SignaturePreviewProps): ReactElement => (
	<iframe
		title="Email signature"
		srcDoc={html}
		className="h-24 w-full max-w-[480px] rounded-md border-0"
		style={{ backgroundColor: INBOX_BACKGROUND[inbox] }}
	/>
);

/**
 * The Gmail signature renders to HTML and shows in a frame, as it stands under a message.
 * The mark comes from `public/email/`. `npm run emails:signature` writes the page to paste
 * into Gmail.
 */
const meta: Meta<typeof SignaturePreview> = {
	title: "Emails/Signature",
	component: SignaturePreview,
	tags: ["autodocs"],
	parameters: { layout: "padded" },
	loaders: [
		async () => ({
			html: await renderEmailSignature({
				name: "Jane Doe",
				role: "Co-founder",
				assetOrigin: "",
			}),
		}),
	],
	render: (args, { loaded }) => (
		<SignaturePreview html={loaded.html} inbox={args.inbox} />
	),
};

export default meta;
type Story = StoryObj<typeof meta>;

/** The signature of a sample person in a light inbox. The play checks that the mark loads. */
export const Signature: Story = {
	play: async ({ canvasElement }) => {
		const frame =
			within(canvasElement).getByTitle<HTMLIFrameElement>("Email signature");

		const expectedResult = true;

		await waitFor(() => {
			const mark = frame.contentDocument?.querySelector("img");
			expect(Boolean(mark?.complete && mark.naturalWidth > 0)).toBe(
				expectedResult,
			);
		});
	},
};

/**
 * The mark in a dark inbox. It shows the mark only: Gmail lightens the text in a dark inbox,
 * and this frame keeps it ink.
 */
export const DarkInbox: Story = {
	args: { inbox: "dark" },
};
