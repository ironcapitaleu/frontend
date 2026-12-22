import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { alwaysBlockingCaptcha } from "@/test/fixtures/captcha/always-blocking";
import { alwaysPassingCaptcha } from "@/test/fixtures/captcha/always-passing";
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
 * The feedback panel guides a visitor through a report. The visitor picks one kind or more, and
 * each kind asks its questions: chips first, then one written answer. "Other" opens a text
 * field. The report carries the facts of the page without showing them. The stories inject a fake sender and a
 * fake bot check, so they need no network.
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

/** The panel as it opens: "Something looks wrong" is picked. */
export const Default: Story = {};

/** A second kind adds its own questions below the first. */
export const TwoKinds: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(
			await page.findByRole("button", { name: "Something broke" }),
		);
		// The questions of the kind unfold, so the check waits for the fold to end.
		await waitFor(() =>
			expect(
				page.getByLabelText("What were you doing when it broke?"),
			).toBeVisible(),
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

/** A send with no answer names what is missing, and sends nothing. */
export const MissingAnswer: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(
			await page.findByRole("button", { name: "Send report" }),
		);
		// The sheet fades in, so the check waits for the fade to end.
		await waitFor(() =>
			expect(page.getByText("Pick an answer or write one.")).toBeVisible(),
		);
	},
};

/** Discard asks in the footer first, and the red Discard takes the focus. */
export const DiscardAsksFirst: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(
			await page.findByLabelText("What did you expect to see?"),
		);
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
		await userEvent.click(
			await page.findByLabelText("What did you expect to see?"),
		);
		await userEvent.paste("Revenue once");
		await userEvent.click(page.getByRole("button", { name: "Discard" }));
		await userEvent.click(page.getByRole("button", { name: "Keep report" }));
		await waitFor(() =>
			expect(page.getByRole("button", { name: "Discard" })).toHaveFocus(),
		);
	},
};

/** Escape answers the question with "Keep report". It does not close the panel. */
export const EscapeKeepsTheReport: Story = {
	args: { onOpenChange: fn() },
	play: async ({ args, canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(
			await page.findByLabelText("What did you expect to see?"),
		);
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
		await userEvent.click(
			await page.findByLabelText("What did you expect to see?"),
		);
		await userEvent.paste("Revenue once");
		page.getByRole("button", { name: "Discard" }).focus();
		await userEvent.keyboard("x{Enter}");
		// The toast fades in, so the check waits for it.
		await waitFor(() =>
			expect(page.getByText("Report discarded.")).toBeVisible(),
		);
	},
};

/** A failed send keeps the draft and asks the visitor to try again. */
export const SendFails: Story = {
	args: { sender: alwaysFailingSender() },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(
			await page.findByRole("button", { name: "A number is wrong" }),
		);
		await userEvent.click(page.getByRole("button", { name: "Send report" }));
		// The toast slides in, so the check waits for it to end.
		await waitFor(() =>
			expect(
				page.getByText("Your report did not send. Try again."),
			).toBeVisible(),
		);
	},
};

/** Until the bot check passes, the send button stays off. */
export const BotCheckPending: Story = {
	args: { captcha: alwaysBlockingCaptcha },
};
