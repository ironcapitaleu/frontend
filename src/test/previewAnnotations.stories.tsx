import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

/**
 * Guards for `.storybook/preview.ts` in the Vitest story run. The Storybook Vitest addon applies the
 * preview on its own. The a11y checks run as `todo`, so they fail no story when the preview is gone.
 * These play tests read the parameters, the default theme class and the base styles of the preview.
 * The `!dev` tag keeps them out of the Storybook sidebar.
 */
const meta: Meta = {
	title: "Test/Preview Annotations",
	tags: ["!dev", "!autodocs"],
	render: () => <p>[PREVIEW]</p>,
};

export default meta;
type Story = StoryObj<typeof meta>;

/** The story receives the parameters of the preview, such as the date matcher of the controls. */
export const AppliesPreviewParameters: Story = {
	play: async ({ parameters }) => {
		const expectedResult = "Date$";

		const result = parameters.controls?.matchers?.date?.source;

		await expect(result).toBe(expectedResult);
	},
};

/** The theme decorator of the preview sets its default theme, dark, on the root element. */
export const AppliesThemeDecorator: Story = {
	play: async () => {
		const expectedResult = true;

		const result = document.documentElement.classList.contains("dark");

		await expect(result).toBe(expectedResult);
	},
};

/** The preview imports `src/index.css`, so the body takes the sans-serif font of the app. */
export const AppliesAppStyles: Story = {
	play: async () => {
		const expectedResult = true;

		const result = getComputedStyle(document.body).fontFamily.includes(
			"Inter Variable",
		);

		await expect(result).toBe(expectedResult);
	},
};
