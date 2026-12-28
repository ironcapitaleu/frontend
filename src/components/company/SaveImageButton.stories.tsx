import type { Meta, StoryObj } from "@storybook/react-vite";
import {
	expect,
	mocked,
	screen,
	spyOn,
	userEvent,
	within,
} from "storybook/test";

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

/** Play test: when the keyboard moves the focus to the button, the tooltip shows its name. */
export const NameOnFocus: Story = {
	args: { camera: alwaysPendingPngCamera },
	play: async () => {
		const expectedResult = "Save as image";

		await userEvent.tab();
		const result = (await screen.findByText(expectedResult)).textContent;

		await expect(result).toBe(expectedResult);
	},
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

/** Play test: if the browser cannot make the image, a toast says so, the console holds the cause, and the button works again. */
export const FailedSave: Story = {
	args: { camera: alwaysFailingPngCamera },
	beforeEach: () => {
		const muted = spyOn(console, "error").mockImplementation(() => {});
		return () => muted.mockRestore();
	},
	play: async ({ canvasElement }) => {
		const expectedResult = {
			message: FAILED_IMAGE,
			isOff: false,
			event: "chart_image_failure",
			cause: "The browser cannot make the image",
		};

		const button = within(canvasElement).getByRole("button");
		await userEvent.click(button);
		const message = await screen.findByText(FAILED_IMAGE);
		const line = JSON.parse(String(mocked(console.error).mock.calls[0]?.[0]));
		const result = {
			message: message.textContent,
			isOff: button.getAttribute("aria-disabled") === "true",
			event: line.event,
			cause: line.context.error,
		};

		await expect(result).toEqual(expectedResult);
	},
};
