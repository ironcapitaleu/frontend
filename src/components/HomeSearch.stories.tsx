import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, userEvent, within } from "storybook/test";

import { CompanySourceProvider } from "@/contexts/CompanySourceContext";
import type { CompanySource } from "@/lib/company/source";
import { alwaysFailingCompanySource } from "@/test/fixtures/company/always-failing";
import { alwaysLoadedCompanySource } from "@/test/fixtures/company/always-loaded";

import HomeSearch from "./HomeSearch";

/** A source whose list never answers, so the search stays in its loading state. */
const neverAnsweringSource: CompanySource = {
	load: () => new Promise(() => {}),
	listCompanies: () => new Promise(() => {}),
};

const loadedSource = alwaysLoadedCompanySource();

/**
 * Wraps the story in a router and a `CompanySourceProvider` that holds the
 * `companySource` parameter, or the six gold fixture companies.
 */
const withSource: Decorator = (Story, { parameters }) => (
	<MemoryRouter>
		<CompanySourceProvider source={parameters.companySource ?? loadedSource}>
			<div className="flex min-h-96 justify-center pt-8">
				<Story />
			</div>
		</CompanySourceProvider>
	</MemoryRouter>
);

/**
 * The search of the home page. It finds a company in `companies.json` by
 * ticker or by name and opens its company page. Ticker matches come first,
 * then name matches, eight at most. The arrow keys move through the matches,
 * Enter opens one, and Escape closes the list. The six gold fixture companies
 * stand in for the list.
 */
const meta: Meta<typeof HomeSearch> = {
	title: "Components/HomeSearch",
	component: HomeSearch,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	decorators: [withSource],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** Before the first input: the field alone, and no file requested. */
export const Empty: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("combobox")).toHaveAttribute(
			"aria-expanded",
			"false",
		);
	},
};

/** The list has not loaded yet: one loading line. */
export const Loading: Story = {
	parameters: { companySource: neverAnsweringSource },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "a");
		await expect(await canvas.findByRole("status")).toHaveTextContent(
			"Loading the company list…",
		);
	},
};

/** Matches for "m": the tickers MSFT and META first, then the names that hold an M. */
export const Results: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "m");
		const options = await canvas.findAllByRole("option");
		await expect(options[0]).toHaveTextContent("MSFT");
	},
};

/** The arrow keys move the active match, which the field names as its active descendant. */
export const KeyboardNavigation: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const field = canvas.getByRole("combobox");
		await userEvent.type(field, "m");
		await canvas.findAllByRole("option");
		await userEvent.keyboard("{ArrowDown}{ArrowDown}");
		const active = canvas.getAllByRole("option")[1];
		await expect(field).toHaveAttribute("aria-activedescendant", active.id);
	},
};

/** No company matches the query: one line says so. */
export const NoMatch: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "zzz");
		await expect(await canvas.findByRole("status")).toHaveTextContent(
			"No company matches “zzz”.",
		);
	},
};

/** `companies.json` did not load: one error line. */
export const Failed: Story = {
	parameters: { companySource: alwaysFailingCompanySource() },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "a");
		await expect(await canvas.findByRole("status")).toHaveTextContent(
			"The company list did not load. Type to try again.",
		);
	},
};
