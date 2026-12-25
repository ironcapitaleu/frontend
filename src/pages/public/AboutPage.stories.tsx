import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect } from "storybook/test";

import AboutPage from "./AboutPage";

/**
 * The About page: what Arkadic gives a visitor, and what is still missing. A
 * router backs its links.
 */
const meta: Meta<typeof AboutPage> = {
	title: "Pages/AboutPage",
	component: AboutPage,
	tags: ["autodocs"],
	parameters: {
		layout: "fullscreen",
	},
	decorators: [
		(Story) => (
			<MemoryRouter>
				<Story />
			</MemoryRouter>
		),
	],
};

export default meta;
type Story = StoryObj<typeof AboutPage>;

/** The full About page with every section. */
export const Default: Story = {};

/** On a phone, each title stands above its content, and the long tags break to fit. */
export const Phone: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const page = canvasElement.ownerDocument.documentElement;

		const expectedResult = 0;

		const result = page.scrollWidth - page.clientWidth;

		await expect(result).toBe(expectedResult);
	},
};
