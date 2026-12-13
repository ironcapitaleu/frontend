import type { ReactElement } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";

import { renderEmailSignature } from "./EmailSignature";

/** The rendered signature, as it stands under a message in Gmail. */
interface SignaturePreviewProps {
	readonly html: string;
}

// White, not a theme token: the frame stands for the white message of Gmail in every theme.
const SignaturePreview = ({ html }: SignaturePreviewProps): ReactElement => (
	<iframe
		title="Email signature"
		srcDoc={html}
		className="h-24 w-full max-w-[480px] rounded-md border-0 bg-white"
	/>
);

/**
 * The Gmail signature renders to HTML and shows in a frame on white, as it stands
 * under a message. The mark comes from `public/email/`. `npm run emails:signature`
 * writes the page to paste into Gmail.
 */
const meta: Meta<typeof SignaturePreview> = {
	title: "Emails/Signature",
	component: SignaturePreview,
	tags: ["autodocs"],
	parameters: { layout: "padded" },
	render: (_args, { loaded }) => <SignaturePreview html={loaded.html} />,
};

export default meta;
type Story = StoryObj<typeof meta>;

/** The signature of a sample person. The play checks that the mark loads. */
export const Signature: Story = {
	loaders: [
		async () => ({
			html: await renderEmailSignature({
				name: "Jane Doe",
				role: "Co-founder",
				assetOrigin: "",
			}),
		}),
	],
	play: async ({ canvasElement }) => {
		const frame =
			within(canvasElement).getByTitle<HTMLIFrameElement>("Email signature");

		const expectedResult = "Co-founder, Arkadic";

		await waitFor(() =>
			expect(frame.contentDocument?.body.textContent).toContain(expectedResult),
		);
	},
};
