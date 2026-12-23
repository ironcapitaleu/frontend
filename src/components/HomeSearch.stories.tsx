import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, fn, userEvent, within } from "storybook/test";

import { CompanySourceProvider } from "@/contexts/CompanySourceContext";
import type { CompanyListSource } from "@/lib/company/source";
import { alwaysFailingCompanyListSource } from "@/test/fixtures/company/always-failing";
import {
	alwaysLoadedCompanyListSource,
	alwaysLoadedCompanySource,
} from "@/test/fixtures/company/always-loaded";

import HomeSearch from "./HomeSearch";

/** A list source that never answers, so the search stays in its loading state. */
const neverAnsweringListSource: CompanyListSource = {
	list: () => new Promise(() => {}),
};

const loadedSource = alwaysLoadedCompanySource();
const loadedListSource = alwaysLoadedCompanyListSource();

/**
 * Wraps the story in a router and a `CompanySourceProvider` whose list source
 * is the `companyListSource` parameter, or the six gold fixture companies.
 */
const withSource: Decorator = (Story, { parameters }) => (
	<MemoryRouter>
		<CompanySourceProvider
			source={loadedSource}
			list={parameters.companyListSource ?? loadedListSource}
		>
			<div className="flex min-h-96 justify-center pt-8">
				<Story />
			</div>
		</CompanySourceProvider>
	</MemoryRouter>
);

/**
 * The search of the home page and of the screener. It finds a company in `companies.json` by
 * ticker, by CIK, or by name, and opens its company page. The matches sit in
 * two groups, "Identifiers" and then "Names", eight at most. Each row is grey,
 * and the part the query matched is ink. The arrow keys move through the matches,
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

/** Before the first input: the field alone. */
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
	parameters: { companyListSource: neverAnsweringListSource },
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

/** Matches for "goog": Alphabet shows GOOG, the ticker that equals the query, not its first ticker GOOGL. */
export const SecondTicker: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "goog");
		const [option] = await canvas.findAllByRole("option");
		await expect(option).toHaveTextContent("GOOGALPHABET INC.");
	},
};

/** Matches for "phab": only the part of the name the query matched, `PHAB`, is ink. */
export const MatchedPartInInk: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "phab");
		const [option] = await canvas.findAllByRole("option");
		await expect(
			within(option).getByText("PHAB", { selector: "span.text-foreground" }),
		).toBeInTheDocument();
	},
};

/** Matches for "320193", the digits of a CIK: Apple, with its CIK on a second line. */
export const ByCik: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "320193");
		const [option] = await canvas.findAllByRole("option");
		await expect(option).toHaveTextContent("CIK 0000320193");
	},
};

/** Matches for "m" in both groups: the label of each group names it. */
export const Groups: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "m");
		const groups = await canvas.findAllByRole("group");
		const labels = groups.map(
			(group) =>
				canvasElement.ownerDocument.getElementById(
					group.getAttribute("aria-labelledby") ?? "",
				)?.textContent,
		);
		await expect(labels).toEqual(["Identifiers", "Names"]);
	},
};

/** A prefix limits the search: for "name:micro", the "Names" chip is pressed. */
export const ScopedByPrefix: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "name:micro");
		await expect(
			await canvas.findByRole("button", { name: "Names" }),
		).toHaveAttribute("aria-pressed", "true");
	},
};

/** A chip writes its prefix into the field, as typing it does. */
export const ChipSetsPrefix: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const field = canvas.getByRole("combobox");
		await userEvent.type(field, "goog");
		await userEvent.click(
			await canvas.findByRole("button", { name: "Tickers" }),
		);
		await expect(field).toHaveValue("ticker:goog");
	},
};

/** The closed legend stays out of the accessibility tree. */
export const ClosedLegend: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "a");
		const toggle = await canvas.findByRole("button", {
			name: "What the prefixes do",
		});
		const legend = canvasElement.ownerDocument.getElementById(
			toggle.getAttribute("aria-controls") ?? "",
		);
		await expect(legend).toHaveAttribute("inert");
	},
};

/** A bare prefix asks for the text it limits, with an example. */
export const BarePrefixAsksForText: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "ticker:");
		await expect(await canvas.findByText(/^Type a ticker/)).toHaveTextContent(
			"Type a ticker, such as brk-b",
		);
	},
};

/** Text after the prefix removes the line that asks for it. */
export const PrefixWithTextAsksNothing: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "ticker:brk");
		await canvas.findByRole("button", { name: "Tickers", pressed: true });
		await expect(canvas.queryByText(/^Type a ticker/)).toBeNull();
	},
};

/** "All" drops the prefix and keeps the text. */
export const AllDropsPrefix: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const field = canvas.getByRole("combobox");
		await userEvent.type(field, "cik:320193");
		await userEvent.click(await canvas.findByRole("button", { name: "All" }));
		await expect(field).toHaveValue("320193");
	},
};

/** The "?" opens the legend, which says what each prefix searches. */
export const PrefixLegend: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "a");
		const toggle = await canvas.findByRole("button", {
			name: "What the prefixes do",
		});
		await userEvent.click(toggle);
		const legend = canvasElement.ownerDocument.getElementById(
			toggle.getAttribute("aria-controls") ?? "",
		);
		await expect(legend).not.toHaveAttribute("inert");
	},
};

/** Under "name:", the panel holds no group of identifiers. */
export const PrefixHidesIdentifiers: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "name:a");
		await canvas.findAllByRole("option");
		await expect(
			canvas.queryByRole("group", { name: "Identifiers" }),
		).not.toBeInTheDocument();
	},
};

/** A bare prefix has not searched yet, so the panel shows no no-match line. */
export const BarePrefix: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "cik:");
		await canvas.findByRole("button", { name: "CIKs", pressed: true });
		await expect(canvas.queryByText(/No company matches/)).toBeNull();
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
	parameters: { companyListSource: alwaysFailingCompanyListSource() },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "a");
		await expect(await canvas.findByRole("status")).toHaveTextContent(
			"The company list did not load. Type to try again.",
		);
	},
};

/**
 * On the screener, the last entry limits the table to the companies whose name
 * or ticker holds the text. The field is empty after it, because the filter row shows the text.
 */
export const OnTheScreener: Story = {
	args: { onLimitTable: fn() },
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);
		const field = canvas.getByRole("combobox");

		const expectedResult = {
			last: "Show every name with “micro”",
			calls: [["micro"]],
		};

		await userEvent.type(field, "micro");
		await canvas.findByRole("option", { name: /MICROSOFT/ });
		const last = canvas.getAllByRole("option").at(-1)?.textContent;
		await userEvent.keyboard("{ArrowUp}{Enter}");
		const calls = (args.onLimitTable as ReturnType<typeof fn>).mock.calls;

		await expect({ last, calls }).toEqual(expectedResult);
	},
};

/** The entry of the screener with the matches above it. */
export const OnTheScreenerOpen: Story = {
	args: { onLimitTable: fn() },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = 2;

		await userEvent.type(canvas.getByRole("combobox"), "micro");
		await canvas.findByRole("option", { name: /MICROSOFT/ });
		const result = canvas.getAllByRole("option").length;

		await expect(result).toBe(expectedResult);
	},
};

/** No company matches on the screener. The entry stands alone under the line that says so. */
export const OnTheScreenerNoMatch: Story = {
	args: { onLimitTable: fn() },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = 1;

		await userEvent.type(canvas.getByRole("combobox"), "zzz");
		await canvas.findByText("No company matches “zzz”.");
		const result = canvas.getAllByRole("option").length;

		await expect(result).toBe(expectedResult);
	},
};

/** The list did not load on the screener. The entry still limits the table. */
export const OnTheScreenerFailed: Story = {
	args: { onLimitTable: fn() },
	parameters: { companyListSource: alwaysFailingCompanyListSource() },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "Show every name with “micro”";

		await userEvent.type(canvas.getByRole("combobox"), "micro");
		const result = (await canvas.findByRole("option")).textContent;

		await expect(result).toBe(expectedResult);
	},
};
