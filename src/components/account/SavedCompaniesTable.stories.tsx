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

/** On a phone, the ticker, the revenue, and the growth stand under the name. */
export const Mobile: Story = {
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
};

/** The removal of the first company runs, so its button is off. */
export const Removing: Story = {
	args: { removing: new Set([entries[0].company.cik]) },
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
