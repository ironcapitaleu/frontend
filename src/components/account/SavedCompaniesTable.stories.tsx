import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, fn, userEvent, within } from "storybook/test";

import { savedCompanyEntries } from "@/lib/savedItems/companyEntries";
import {
	DATED_SCREENER_ROWS,
	fakeSavedCompanies,
} from "../../test/fixtures/savedItems/companies";
import { SavedCompaniesTable } from "./SavedCompaniesTable";

const entries = savedCompanyEntries(fakeSavedCompanies, DATED_SCREENER_ROWS);

/** Saved companies with their figures. The saves and the filing dates are sample data. */
const meta: Meta<typeof SavedCompaniesTable> = {
	title: "Components/Account/SavedCompaniesTable",
	component: SavedCompaniesTable,
	tags: ["autodocs"],
	args: { entries, removing: new Set<string>(), onRemove: fn() },
	decorators: [
		(Story) => (
			<MemoryRouter>
				<div className="max-w-6xl">
					<Story />
				</div>
			</MemoryRouter>
		),
	],
};

export default meta;
type Story = StoryObj<typeof SavedCompaniesTable>;

/** Six companies, the newest filing first. */
export const Default: Story = {};

/** The first company stopped filing, and its net loss is far above its revenue. */
const withExtremes = [
	{
		...entries[0],
		row: {
			...DATED_SCREENER_ROWS[0],
			active: false,
			latestFiled: "2024-02-02",
			netMarginTtm: -11_141.667,
		},
	},
	...entries.slice(1),
];

/** On a tablet, a long name wraps and each figure keeps one line. */
export const Tablet: Story = {
	args: { entries: withExtremes },
	globals: { viewport: { value: "tablet", isRotated: false } },
};

/** On a phone, the ticker, the revenue, and the growth stand under the name. */
export const Mobile: Story = {
	args: { entries: withExtremes },
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** The data of today does not hold the second company. */
export const CompanyWithoutFigures: Story = {
	args: {
		entries: [
			entries[0],
			{
				company: { cik: "0000000009", savedAt: new Date("2026-12-01") },
				row: null,
			},
		],
	},
	play: async ({ canvasElement }) => {
		const expectedResult = "Remove CIK 0000000009";

		const result = within(canvasElement).getAllByRole("button")[1];

		await expect(result).toHaveAccessibleName(expectedResult);
	},
};

/** The removal of the first company runs, so its button is off. */
export const Removing: Story = {
	args: { removing: new Set([entries[0].company.cik]) },
	play: async ({ canvasElement }) => {
		const expectedResult = { isOff: "true", opacity: "0.5" };

		const button = within(canvasElement).getByRole("button", {
			name: "Remove APPLE INC.",
		});
		const result = {
			isOff: button.getAttribute("aria-disabled"),
			opacity: getComputedStyle(button).opacity,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** "Remove" passes the entry of its row. */
export const RemovePressed: Story = {
	play: async ({ canvasElement, args: { onRemove } }) => {
		const button = within(canvasElement).getByRole("button", {
			name: "Remove NVIDIA CORP",
		});

		const expectedResult = [entries[3], button];

		await userEvent.click(button);

		await expect(onRemove).toHaveBeenLastCalledWith(...expectedResult);
	},
};
