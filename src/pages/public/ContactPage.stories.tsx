import type { Meta, StoryObj } from "@storybook/react-vite";

import { MemoryRouter } from "react-router";

import { alwaysBlockingCaptcha } from "../../test/fixtures/captcha/always-blocking";
import { alwaysPassingCaptcha } from "../../test/fixtures/captcha/always-passing";
import ContactPage from "./ContactPage";

/**
 * The contact page: a two-column band with the get-in-touch heading, the
 * address and email column, and the message form built from the form-control
 * primitives. The form waits for a captcha token before it enables the submit
 * button. Each story injects a fake captcha, so no story loads the Turnstile
 * script from the network. The
 * decorator mirrors `Layout` (a full-height flex column) so the band fills the
 * viewport, and a router backs the Privacy Policy link in the consent row.
 */
const meta: Meta<typeof ContactPage> = {
	title: "Pages/ContactPage",
	component: ContactPage,
	tags: ["autodocs"],
	parameters: {
		layout: "fullscreen",
	},
	decorators: [
		(Story) => (
			<MemoryRouter>
				<div className="min-h-screen flex flex-col">
					<Story />
				</div>
			</MemoryRouter>
		),
	],
};

export default meta;
type Story = StoryObj<typeof ContactPage>;

/** The contact form before the captcha passes, so the submit button is disabled. */
export const Default: Story = {
	args: {
		captcha: alwaysBlockingCaptcha,
	},
};

/** The ready-to-send state: the captcha has passed, so the button is live. */
export const ReadyToSend: Story = {
	args: {
		captcha: alwaysPassingCaptcha,
	},
};
