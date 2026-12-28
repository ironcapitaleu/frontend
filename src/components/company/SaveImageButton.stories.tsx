import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, within } from "storybook/test";

import { Toaster } from "@/components/ui/sonner";
import { alwaysFailingPngCamera } from "@/test/fixtures/pngCamera";
import { FAILED_IMAGE, SaveImageButton } from "./SaveImageButton";

/**
 * The button that saves a chart as a PNG image. The segment charts show it
 * while the card shows its "Data" table.
 */
const meta: Meta<typeof SaveImageButton> = {
	title: "Company/SaveImageButton",
	component: SaveImageButton,
	tags: ["autodocs"],
	args: {
		image: async () => <p>Picture</p>,
		fileName: "EXMP-revenue-by-segment.png",
		camera: alwaysFailingPngCamera,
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

/** Play test: if the browser cannot make the image, a toast says so, and the button works again. */
export const FailedSave: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = { message: FAILED_IMAGE, isOff: false };

		const button = within(canvasElement).getByRole("button");
		await userEvent.click(button);
		const message = await screen.findByText(FAILED_IMAGE);
		const result = {
			message: message.textContent,
			isOff: button.getAttribute("aria-disabled") === "true",
		};

		await expect(result).toEqual(expectedResult);
	},
};
