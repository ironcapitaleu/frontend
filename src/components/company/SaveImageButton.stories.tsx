import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, spyOn, userEvent, within } from "storybook/test";

import { Toaster } from "@/components/ui/sonner";
import {
	alwaysFailingPngCamera,
	alwaysPendingPngCamera,
} from "@/test/fixtures/pngCamera";
import { FAILED_IMAGE, SaveImageButton } from "./SaveImageButton";

/** The button that saves a chart as a PNG image. */
const meta: Meta<typeof SaveImageButton> = {
	title: "Company/SaveImageButton",
	component: SaveImageButton,
	tags: ["autodocs"],
	args: {
		image: async () => <p>Picture</p>,
		fileName: "EXMP-revenue-by-segment.png",
	},
	decorators: [
		(Story) => (
			<>
				<Story />
				<Toaster />
			</>
		),
	],
};

export default meta;
type Story = StoryObj<typeof SaveImageButton>;

/** The button at rest. */
export const Playground: Story = {
	args: { camera: alwaysPendingPngCamera },
};

/** Play test: while the image is on the way, the button is off, so a second click saves no second file. */
export const Saving: Story = {
	args: { camera: alwaysPendingPngCamera },
	play: async ({ canvasElement }) => {
		const expectedResult = "true";

		const button = within(canvasElement).getByRole("button");
		await userEvent.click(button);
		const result = button.getAttribute("aria-disabled");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: if the browser cannot make the image, a toast says so, the console names the event, and the button works again. */
export const FailedSave: Story = {
	args: { camera: alwaysFailingPngCamera },
	play: async ({ canvasElement }) => {
		const consoleError = spyOn(console, "error").mockImplementation(() => {});

		const expectedResult = {
			message: FAILED_IMAGE,
			isOff: false,
			event: "chart_image_failure",
		};

		const button = within(canvasElement).getByRole("button");
		await userEvent.click(button);
		const message = await screen.findByText(FAILED_IMAGE);
		const result = {
			message: message.textContent,
			isOff: button.getAttribute("aria-disabled") === "true",
			event: JSON.parse(String(consoleError.mock.calls[0]?.[0])).event,
		};

		await expect(result).toEqual(expectedResult);
	},
};
