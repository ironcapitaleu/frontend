import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";

import NotFoundPage from "./NotFoundPage";

/**
 * The 404 page, shown for any unmatched route. The mark misses its middle
 * pillar: the page is not there. Under it sit the code, the title, one line,
 * and links to the Screener and home. It takes no props, so its one state is
 * the rendered page. Wrapped in a `MemoryRouter` because the links are
 * react-router `<Link>`s. The decorator mirrors `Layout` (a full-height flex
 * column) so the `flex-1` root centers in the viewport the way it does in the
 * running app.
 */
const meta: Meta<typeof NotFoundPage> = {
	title: "Pages/NotFoundPage",
	component: NotFoundPage,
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
type Story = StoryObj<typeof NotFoundPage>;

/** The full 404 page. */
export const Default: Story = {};
