import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";

import AboutPage from "./AboutPage";

/**
 * The About page: the opening statement, one real figure with the filed values behind it, how a
 * figure comes from a report, the tools, what Arkadic leaves to the reader, what is still missing,
 * and who makes it. It holds no state and takes no props. A router backs its links.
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
