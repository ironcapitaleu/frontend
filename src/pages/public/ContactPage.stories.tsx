import type { Meta, StoryObj } from "@storybook/react-vite";

import { MemoryRouter } from "react-router";
import { expect, within } from "storybook/test";

import { alwaysBlockingCaptcha } from "../../test/fixtures/captcha/always-blocking";
import { alwaysPassingCaptcha } from "../../test/fixtures/captcha/always-passing";
import {
	fontSizeOf,
	ON_A_PHONE,
	ON_A_WIDE_TOUCH_SCREEN,
} from "../../test/touchScreens";
import ContactPage from "./ContactPage";

/** Delivers every message, so the form is live. */
const deliver = async (): Promise<void> => {};

/**
 * The contact page: the heading, the place, and the message form. The form is disabled if no
 * `sendMessage` can deliver a message. A live form waits for a captcha token before it enables the
 * submit button. Each story with a live form injects a fake captcha, so no story loads the
 * Turnstile script from the network. The decorator mirrors `Layout` (a full-height flex column) so
 * the band fills the viewport, and a router backs the Privacy Policy link in the consent row.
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

/** The page without an action that delivers a message: the form is disabled. */
export const Disabled: Story = {};

/** The contact form before the captcha passes, so the submit button is disabled. */
export const WaitingForCaptcha: Story = {
	args: {
		captcha: alwaysBlockingCaptcha,
		sendMessage: deliver,
	},
};

/** The ready-to-send state: the captcha has passed, so the button is live. */
export const ReadyToSend: Story = {
	args: {
		captcha: alwaysPassingCaptcha,
		sendMessage: deliver,
	},
};

/** Play test: on a phone, the subject has 18 px, the size of the text fields around it. */
export const SubjectHasLargeTextOnAPhone: Story = {
	...WaitingForCaptcha,
	...ON_A_PHONE,
	play: async ({ canvasElement }) => {
		const subject = await within(canvasElement).findByRole("combobox", {
			name: /subject/i,
		});

		const expectedResult = 18;

		const result = fontSizeOf(subject);

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: on a touch screen wider than 768 px, such as a large phone in
 * landscape, the subject has 18 px.
 */
export const SubjectHasLargeTextOnAWideTouchScreen: Story = {
	...SubjectHasLargeTextOnAPhone,
	...ON_A_WIDE_TOUCH_SCREEN,
};
