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

/**
 * The first company stopped filing, and its net loss is far above its revenue. The
 * second company has no revenue and no growth.
 */
const withExtremes = savedCompanyEntries(fakeSavedCompanies, [
	{
		...DATED_SCREENER_ROWS[0],
		active: false,
		latestFiled: "2024-02-02",
		netMarginTtm: -11_141.667,
	},
	{ ...DATED_SCREENER_ROWS[1], revenueTtm: null, revenueGrowthTtm: null },
	...DATED_SCREENER_ROWS.slice(2),
]);

/**
 * A screen of 640 px leaves 608 px for the table. There, a long name wraps and each
 * figure stays inside its column.
 */
export const Tablet: Story = {
	args: { entries: withExtremes },
	globals: { viewport: { value: "tablet", isRotated: false } },
	decorators: [
		(Story) => (
			<div className="w-[608px]">
				<Story />
			</div>
		),
	],
	play: async ({ canvasElement }) => {
		const expectedResult = { cellsTooNarrow: [], tableFits: true };

		const canvas = within(canvasElement);
		const table = canvas.getByRole("table");
		const result = {
			cellsTooNarrow: canvas
				.getAllByRole("cell")
				.filter((cell) => cell.scrollWidth > cell.clientWidth)
				.map((cell) => cell.textContent),
			tableFits: table.offsetWidth <= (table.parentElement?.clientWidth ?? 0),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * On a phone, the ticker, the revenue, and the growth stand under the name. A mark says
 * that a company stopped filing. A tap anywhere in the cell of the name opens the
 * company.
 */
export const Mobile: Story = {
	args: { entries: withExtremes },
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const [expectedResult] = within(canvasElement).getAllByRole("link");

		const cell = expectedResult.closest("th")?.getBoundingClientRect();
		const result = document.elementFromPoint(
			(cell?.left ?? 0) + 4,
			(cell?.bottom ?? 0) - 4,
		);

		await expect(result).toBe(expectedResult);
	},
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
