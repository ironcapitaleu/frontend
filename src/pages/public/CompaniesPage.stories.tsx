import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, userEvent, waitFor } from "storybook/test";

import { CompanySourceProvider } from "../../contexts/CompanySourceContext";
import type {
	CompanyListing,
	CompanyListSource,
} from "../../lib/company/source";
import { alwaysFailingCompanyListSource } from "../../test/fixtures/company/always-failing";
import { alwaysLoadedCompanyListSource } from "../../test/fixtures/company/always-loaded";
import CompaniesPage from "./CompaniesPage";

const loadedSource = alwaysLoadedCompanyListSource();
const failingSource = alwaysFailingCompanyListSource();
const pendingSource: CompanyListSource = { list: () => new Promise(() => {}) };

/** One company for each letter and one for the digits, so the row of letters is as long as on the site. */
const EVERY_LETTER: readonly CompanyListing[] = [
	..."ABCDEFGHIJKLMNOPQRSTUVWXYZ3",
].map((first) => ({
	cik: first,
	name: `${first} HOLDINGS INTERNATIONAL CORP`,
	tickers: [`${first}X`],
}));

/**
 * The page with a link to each active company, from A to Z. The list comes from the source in
 * `parameters`, by default the six gold fixtures. `Phone` passes its own companies instead.
 */
const meta: Meta<typeof CompaniesPage> = {
	title: "Pages/CompaniesPage",
	component: CompaniesPage,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen", listed: loadedSource },
	decorators: [
		(Story, { parameters }) => (
			<CompanySourceProvider listed={parameters.listed}>
				<MemoryRouter initialEntries={["/companies"]}>
					<Story />
				</MemoryRouter>
			</CompanySourceProvider>
		),
	],
};

export default meta;
type Story = StoryObj<typeof CompaniesPage>;

/** The row of letters and the section of each letter. */
export const Default: Story = {};

/** The links in one column on a phone, and the letters in several rows. Nothing scrolls sideways. */
export const Phone: Story = {
	args: { listings: EVERY_LETTER },
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvas, canvasElement }) => {
		await canvas.findByRole("heading", { name: "M" });
		const page = canvasElement.ownerDocument.documentElement;

		const expectedResult = 0;

		const result = page.scrollWidth - page.clientWidth;

		await expect(result).toBe(expectedResult);
	},
};

/** A press on a letter moves the focus to its section. */
export const JumpToLetter: Story = {
	play: async ({ canvas }) => {
		await userEvent.click(await canvas.findByRole("link", { name: "M" }));

		await waitFor(() =>
			expect(canvas.getByRole("heading", { name: "M" })).toHaveFocus(),
		);
	},
};

/** The page while its list loads. */
export const Loading: Story = { parameters: { listed: pendingSource } };

/** The page after its list did not load. */
export const Failed: Story = { parameters: { listed: failingSource } };
