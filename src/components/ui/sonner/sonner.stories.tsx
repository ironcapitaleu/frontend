import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { Button } from "../button";
import { Toaster, toast } from ".";

/**
 * A `Toaster` mounts the toast portal once near the app root, then any module
 * raises non-blocking feedback through the `toast` API. Use it for the outcome
 * of an action, such as a saved form or a failed request, when a modal
 * interrupts more than the message is worth.
 *
 * The toaster follows the app's class-based theme, so the toasts repaint with
 * the Storybook theme toggle. `richColors` gives success, error, and info their
 * own accent.
 *
 * `sonner` holds one global toast store shared by every `Toaster`, so a raised
 * toast lives until its own timeout regardless of which story is open. The
 * single story below raises all three kinds from one toaster for that reason,
 * rather than splitting them across separate stories that leak each other's
 * toasts.
 */
const meta: Meta<typeof Toaster> = {
	title: "Components/Toaster",
	component: Toaster,
	tags: ["autodocs"],
	parameters: {
		layout: "centered",
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Each button raises one toast, so the success, error, and info accents show
 * together. A toast stays until it times out, so raising all three stacks them.
 */
export const Default: Story = {
	render: () => (
		<div className="flex flex-wrap items-center gap-3">
			<Button
				variant="outline"
				onClick={() => toast.success("Company saved to your list.")}
			>
				Show success
			</Button>
			<Button variant="outline" onClick={() => toast.error("The save failed.")}>
				Show error
			</Button>
			<Button
				variant="outline"
				onClick={() => toast.info("New filings arrived overnight.")}
			>
				Show info
			</Button>
			<Toaster />
		</div>
	),
};

/** A centered toast is as wide as its text and sits in the middle of the window. */
export const Centered: Story = {
	render: () => (
		<>
			<Button variant="outline" onClick={() => toast("Feedback discarded.")}>
				Show message
			</Button>
			<Toaster position="bottom-center" />
		</>
	),
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: "Show message" }));
		const text = await page.findByText("Feedback discarded.");
		const box = text.closest("[data-sonner-toast]")?.getBoundingClientRect();
		const { left = 0, right = 0 } = box ?? {};
		// The window without the room of the scrollbar, which `innerWidth` includes.
		const pageWidth = document.documentElement.getBoundingClientRect().width;
		await expect({
			isCentered: Math.abs((left + right) / 2 - pageWidth / 2) <= 1,
			isNarrow: right - left < 240,
		}).toEqual({ isCentered: true, isNarrow: true });
	},
};
