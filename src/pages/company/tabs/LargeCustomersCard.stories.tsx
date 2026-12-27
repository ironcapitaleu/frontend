import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, screen, userEvent, within } from "storybook/test";

import { CompanySourceProvider } from "../../../contexts/CompanySourceContext";
import {
	customerListSource,
	manyLargeCustomers,
	onlyLargeCustomers,
	withLargeCustomers,
} from "../../../test/fixtures/company/with-large-customers";
import { headerControls } from "../../../test/cardControls";
import { ON_A_WIDE_TOUCH_SCREEN } from "../../../test/touchScreens";
import { LargeCustomersCard } from "./LargeCustomersCard";

const VIEWPORTS = {
	phone: {
		name: "Phone",
		styles: { width: "390px", height: "844px" },
		type: "mobile",
	},
	desktop: {
		name: "Desktop",
		styles: { width: "1280px", height: "1024px" },
		type: "desktop",
	},
} as const;

const desktop = { viewport: { value: "desktop", isRotated: false } };
const phone = { viewport: { value: "phone", isRotated: false } };

/**
 * Card 3.6 on made-up customers: a listed company, a customer without a name, and a long list.
 */
const meta: Meta<typeof LargeCustomersCard> = {
	title: "Pages/CompanyPage/LargeCustomersCard",
	component: LargeCustomersCard,
	tags: ["autodocs"],
	args: { file: withLargeCustomers(), position: 6 },
	parameters: { viewport: { options: VIEWPORTS } },
	decorators: [
		(Story) => (
			<CompanySourceProvider list={customerListSource}>
				<MemoryRouter>
					<div className="p-4">
						<Story />
					</div>
				</MemoryRouter>
			</CompanySourceProvider>
		),
	],
};

export default meta;
type Story = StoryObj<typeof LargeCustomersCard>;

/** Returns the names of the rows, from the largest share to the smallest. */
function customerNames(canvasElement: HTMLElement): string[] {
	return within(canvasElement)
		.getAllByRole("rowheader")
		.map((cell) => cell.textContent ?? "");
}

/** Play test: a listed customer links to its company page, and the light theme shows it at 1280 px. */
export const Named: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = "/companies/EXST";

		const link = await within(canvasElement).findByRole("link", {
			name: "Example Stores Inc.",
		});
		const result = link.getAttribute("href");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: the picker shows an older fiscal year, in the dark theme at 1280 px. */
export const OlderYearDark: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = "FY2025 · share of the total revenue, as filed";

		await userEvent.click(
			within(canvasElement).getByRole("combobox", {
				name: "Fiscal year of the customers",
			}),
		);
		await userEvent.click(
			await screen.findByRole("option", { name: "FY2025" }),
		);
		const result = await within(canvasElement).findByText(expectedResult);

		await expect(result).toBeVisible();
	},
};

/** Play test: the picker of the fiscal year is at least 44 px tall at 390 px. */
export const PickerOnPhone: Story = {
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const picker = await within(canvasElement).findByRole("combobox", {
			name: "Fiscal year of the customers",
		});

		const expectedResult = true;

		const result = picker.getBoundingClientRect().height >= 44;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a customer without a name has no link to a company, and one fiscal year has no picker. */
export const Unnamed: Story = {
	args: { file: onlyLargeCustomers([["2026-01-25", "Customer A", 0.104]]) },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = {
			links: ["Report↗ 0000000001-26-000001, opens SEC EDGAR"],
			pickers: 0,
		};

		const result = {
			links: canvas.getAllByRole("link").map((link) => link.textContent),
			pickers: canvas.queryAllByRole("combobox").length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a customer whose CIK the list does not hold stays text next to a listed one, at 1280 px. */
export const Unlisted: Story = {
	args: {
		file: withLargeCustomers([
			["2026-01-25", "Example Stores Inc.", 0.29, "0000000002"],
			["2026-01-25", "Example Foods Inc.", 0.15, "0000000009"],
		]),
	},
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByRole("link", { name: "Example Stores Inc." });

		const expectedResult = null;

		const result = canvas.queryByRole("link", { name: "Example Foods Inc." });

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a company whose last fiscal year has no large customer, at 390 px. The caption says so. */
export const EndedOnPhone: Story = {
	args: { file: withLargeCustomers([["2025-01-26", "Customer A", 0.12]]) },
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult =
			"FY2025 · share of the total revenue, as filed · none in our data after FY2025";

		const result = within(canvasElement).getByText(expectedResult);

		await expect(result).toBeVisible();
	},
};

/** Play test: the group of the ten largest customers follows the single customers under its own row, at 1280 px. */
export const Groups: Story = {
	args: {
		file: withLargeCustomers([
			["2026-01-25", "Ten Largest Customers", 0.73, null, true],
			["2026-01-25", "Largest Customer", 0.24],
			["2026-01-25", "Second Largest Customer", 0.11],
		]),
	},
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"Largest Customer",
			"Second Largest Customer",
			"Groups of customers",
			"Ten Largest Customers",
		];

		const result = [...canvasElement.querySelectorAll("tbody th")].map(
			(cell) => cell.textContent,
		);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the "?" opens what the card shows, at 390 px in the dark theme. */
export const ExplainedOnPhoneDark: Story = {
	args: {
		file: withLargeCustomers([
			["2026-01-25", "Ten Largest Customers", 0.73, null, true],
			["2026-01-25", "Largest Customer", 0.24],
		]),
	},
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = null;

		await userEvent.click(
			canvas.getByRole("button", { name: "What Large Customers shows" }),
		);
		const result = canvas
			.getByText(/Companies must report any customer with 10% or more/)
			.closest("[inert]");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: nine customers at 1280 px, in the light theme. The largest share leads. */
export const LongList: Story = {
	args: { file: manyLargeCustomers() },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = [..."ABCDEFGH"].map(
			(letter) => `Customer ${letter}`,
		);

		const result = customerNames(canvasElement).slice(0, 8);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: nine customers at 390 px, in the dark theme. The table shows every column without a scroll. */
export const LongListOnPhoneDark: Story = {
	args: { file: manyLargeCustomers() },
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const box = within(canvasElement).getByRole("table").parentElement;

		const expectedResult = box?.clientWidth;

		const result = box?.scrollWidth;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a company without a large customer in its file shows no card. */
export const WithoutCustomers: Story = {
	args: { file: withLargeCustomers([]) },
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = null;

		const result = within(canvasElement).queryByRole("region");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: on a wide touch screen, the select of the fiscal year is at least 44 px tall. */
export const HeaderControlsOnTouchScreen: Story = {
	...ON_A_WIDE_TOUCH_SCREEN,
	play: async ({ canvasElement }) => {
		const expectedResult = [
			{ name: "Fiscal year of the customers", isTall: true },
		];

		const result = headerControls(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};
