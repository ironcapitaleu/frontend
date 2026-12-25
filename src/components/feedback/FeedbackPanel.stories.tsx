import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/contexts/ThemeContext";
import type { FeedbackOutcome } from "@/lib/feedback/report";
import { drawnFrames, failSlowly } from "@/test/failSlowly";
import { alwaysBlockingCaptcha } from "@/test/fixtures/captcha/always-blocking";
import { alwaysPassingCaptcha } from "@/test/fixtures/captcha/always-passing";
import { passingOnceCaptcha } from "@/test/fixtures/captcha/passing-once";
import {
	alwaysFailingSender,
	alwaysFilingSender,
} from "@/test/fixtures/feedback/feedback-sender";

import { FeedbackPanel } from "./FeedbackPanel";

/** Gives the panel the theme it reads, and the toaster it reports to. */
const withTheme: Decorator = (Story) => (
	<ThemeProvider>
		<Story />
		<Toaster />
	</ThemeProvider>
);

/**
 * The feedback panel sums up what a visitor wants to tell the team. It lists the marks by page and
 * ends with one optional note. With no marks it asks for a kind and a note. The report carries the
 * facts of the page without showing them. The stories inject a fake sender and a fake bot check, so
 * they need no network.
 */
const meta: Meta<typeof FeedbackPanel> = {
	title: "Feedback/FeedbackPanel",
	component: FeedbackPanel,
	decorators: [withTheme],
	parameters: {
		layout: "fullscreen",
		docs: { story: { inline: false, iframeHeight: 720 } },
	},
	args: {
		open: true,
		onOpenChange: () => {},
		marking: false,
		onMarkingChange: () => {},
		sender: alwaysFilingSender(),
		captcha: alwaysPassingCaptcha,
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

/** The panel as it opens, with no marks: three kinds and one note. */
export const Default: Story = {};

/** A picked kind takes its color, and the hint of the note asks for that kind. */
export const PickedKind: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(await page.findByRole("button", { name: "Bug" }));
		await expect(page.getByPlaceholderText("What does not work?")).toBe(
			page.getByLabelText("What's on your mind?"),
		);
	},
};

/** The summary of a visitor who marked a value: the mark under its page, and an optional last note. */
export const WithAMark: Story = {
	render: function Render(args) {
		const [open, setOpen] = useState(true);
		const [marking, setMarking] = useState(false);
		return (
			<>
				<p className="p-8">Revenue 416.2</p>
				<FeedbackPanel
					{...args}
					open={open}
					onOpenChange={setOpen}
					marking={marking}
					onMarkingChange={setMarking}
				/>
			</>
		);
	},
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(
			await page.findByRole("button", { name: "Mark the page" }),
		);
		await userEvent.click(page.getByText("Revenue 416.2"));
		await userEvent.click(
			await page.findByRole("button", { name: "Wrong data" }),
		);
		await userEvent.type(
			page.getByLabelText("What's on your mind here?"),
			"The filing says 410.0",
		);
		await userEvent.click(page.getByRole("button", { name: "Save" }));
		await userEvent.click(
			await page.findByRole("button", { name: "Open summary" }),
		);
		await waitFor(() =>
			expect(
				page.getByLabelText(/Anything else you would like to let us know/),
			).toBeVisible(),
		);
	},
};

/** A visitor who picked a kind before the first mark keeps the buttons for the last note. */
export const WithAMarkAndAKind: Story = {
	...WithAMark,
	play: async (context) => {
		const page = within(context.canvasElement.ownerDocument.body);
		await userEvent.click(await page.findByRole("button", { name: "Bug" }));
		await WithAMark.play?.(context);
		await expect(page.getByRole("button", { name: "Bug" })).toHaveAttribute(
			"aria-pressed",
			"true",
		);
	},
};

/** A drawn image that stands in for a screenshot of a page. */
async function sampleScreenshot(): Promise<File> {
	const canvas = document.createElement("canvas");
	canvas.width = 640;
	canvas.height = 400;
	const context = canvas.getContext("2d");
	if (context !== null) {
		context.fillStyle = "#e5e7eb";
		context.fillRect(0, 0, 640, 400);
		context.fillStyle = "#b91c1c";
		context.fillRect(80, 120, 160, 200);
	}
	const blob = await new Promise<Blob | null>((resolve) =>
		canvas.toBlob(resolve, "image/png"),
	);
	return new File([blob ?? ""], "screenshot.png", { type: "image/png" });
}

/** A screenshot shows as a thumbnail with its own note and a remove button. */
export const WithScreenshot: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.upload(
			await page.findByTestId("screenshot-input"),
			await sampleScreenshot(),
		);
		await waitFor(() =>
			expect(page.getByLabelText("Note for screenshot 1")).toBeVisible(),
		);
	},
};

/** A file that is not a PNG, JPEG or WebP image stays out, and the line under the zone says why. */
export const RefusedScreenshot: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const svg = new File(["<svg/>"], "chart.svg", { type: "image/svg+xml" });
		// The file picker offers images only, so the check turns that filter off.
		await userEvent
			.setup({ applyAccept: false })
			.upload(await page.findByTestId("screenshot-input"), svg);
		await waitFor(() =>
			expect(page.getByText("Add a PNG, JPEG or WebP image.")).toBeVisible(),
		);
	},
};

/** A send with no note and no mark names what is missing, and sends nothing. */
export const MissingNote: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(
			await page.findByRole("button", { name: "Send feedback" }),
		);
		// The sheet fades in, so the check waits for the fade to end.
		await waitFor(() =>
			expect(
				page.getByText("Write a note or mark the page first."),
			).toBeVisible(),
		);
	},
};

/** Discard asks in the footer first, and the red Discard takes the focus. */
export const DiscardAsksFirst: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(await page.findByLabelText("What's on your mind?"));
		await userEvent.paste("Revenue once");
		await userEvent.click(page.getByRole("button", { name: "Discard" }));
		await waitFor(() =>
			expect(page.getByRole("button", { name: "Discard" })).toHaveFocus(),
		);
	},
};

/** A kept report gives the focus back to Discard, so a keyboard visitor stays in the footer. */
export const KeptReportFocusesDiscard: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(await page.findByLabelText("What's on your mind?"));
		await userEvent.paste("Revenue once");
		await userEvent.click(page.getByRole("button", { name: "Discard" }));
		await userEvent.click(page.getByRole("button", { name: "Keep feedback" }));
		await waitFor(() =>
			expect(page.getByRole("button", { name: "Discard" })).toHaveFocus(),
		);
	},
};

/** Escape answers the question with "Keep feedback". It does not close the panel. */
export const EscapeKeepsTheReport: Story = {
	args: { onOpenChange: fn() },
	play: async ({ args, canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(await page.findByLabelText("What's on your mind?"));
		await userEvent.paste("Revenue once");
		await userEvent.click(page.getByRole("button", { name: "Discard" }));
		await userEvent.keyboard("{Escape}");
		await expect(args.onOpenChange).not.toHaveBeenCalled();
	},
};

/** X asks to discard when no field has the focus, and Enter confirms. */
export const XThenEnterDiscards: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(await page.findByLabelText("What's on your mind?"));
		await userEvent.paste("Revenue once");
		page.getByRole("button", { name: "Discard" }).focus();
		await userEvent.keyboard("x{Enter}");
		// The toast fades in, so the check waits for it.
		await waitFor(() =>
			expect(page.getByText("Feedback discarded.")).toBeVisible(),
		);
	},
};

/** A failed send keeps the draft and asks the visitor to try again. */
export const SendFails: Story = {
	args: { sender: alwaysFailingSender() },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.type(
			await page.findByLabelText("What's on your mind?"),
			"The total is wrong.",
		);
		await userEvent.click(page.getByRole("button", { name: "Send feedback" }));
		// The toast slides in, so the check waits for it to end.
		await waitFor(() =>
			expect(
				page.getByText("Your feedback did not send. Try again."),
			).toBeVisible(),
		);
	},
};

const failingSend = fn(() =>
	failSlowly().catch((): FeedbackOutcome => "failed"),
);

/** A failed send needs a new bot check. "Send feedback" is off until then and keeps the focus. */
export const KeepsFocusAfterFailedSend: Story = {
	args: { sender: { send: failingSend }, captcha: passingOnceCaptcha },
	play: async ({ canvasElement }) => {
		failingSend.mockClear();
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.type(
			await page.findByLabelText("What's on your mind?"),
			"The total is wrong.",
		);
		const button = page.getByRole("button", { name: "Send feedback" });

		const expectedResult = { hasFocus: true, isOff: "true" };

		await userEvent.click(button);
		await failingSend.mock.results[0].value;
		// The button stays off after the answer, so the browser can still take the focus.
		await drawnFrames();
		const result = {
			hasFocus: button === canvasElement.ownerDocument.activeElement,
			isOff: button.getAttribute("aria-disabled"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Until the bot check passes, the send button stays off. */
export const BotCheckPending: Story = {
	args: { captcha: alwaysBlockingCaptcha },
};
