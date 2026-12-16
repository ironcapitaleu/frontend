import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, userEvent, within } from "storybook/test";

import { CompanySourceProvider } from "@/contexts/CompanySourceContext";
import {
	alwaysLoadedCompanyListSource,
	alwaysLoadedCompanySource,
} from "@/test/fixtures/company/always-loaded";

import HomePage from "./HomePage";

const companySource = alwaysLoadedCompanySource();
const companyListSource = alwaysLoadedCompanyListSource();

/**
 * The landing page: a centered hero with the brand title, the product tagline,
 * and the `HomeSearch`. It takes no props, so its single meaningful state is
 * the rendered hero, captured here for the visual (Layer 2) record. The states
 * of the search live in the `HomeSearch` stories. The decorator mirrors
 * `Layout` (a full-height flex column) so the hero centers in the viewport the
 * way it does in the running app, and gives the search a router and the six
 * gold fixture companies.
 */
const meta: Meta<typeof HomePage> = {
	title: "Pages/HomePage",
	component: HomePage,
	tags: ["autodocs"],
	parameters: {
		layout: "fullscreen",
	},
	decorators: [
		(Story) => (
			<MemoryRouter>
				<CompanySourceProvider source={companySource} list={companyListSource}>
					<div className="min-h-screen flex flex-col">
						<Story />
					</div>
				</CompanySourceProvider>
			</MemoryRouter>
		),
	],
};

export default meta;
type Story = StoryObj<typeof HomePage>;

/**
 * The landing hero with the brand title, tagline, and search field. Typing
 * `aapl` lists Apple from the fixture companies.
 */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "aapl");
		await expect(
			await canvas.findByRole("option", { name: /APPLE INC/ }),
		).toBeInTheDocument();
	},
};
