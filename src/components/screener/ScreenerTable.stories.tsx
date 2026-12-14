import { useState } from "react";

import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import {
	STOPPED_FILER_SCREENER_ROW,
	STORY_SCREENER_ROWS,
} from "@/test/fixtures/screener/screener-rows";

import { ScreenerTable } from "./ScreenerTable";
import { type SortConfig, nextSortConfig, sortRows } from "./screener.logic";

/**
 * The screener's results table with the default columns of DESIGN.md §7, in
 * five groups. The company cell shows the name, then the ticker and the latest
 * quarter end in mono. Numbers are right-aligned in mono, and a missing value
 * reads as a dimmed dash. Growth and free cash flow take `positive` or
 * `negative` by sign.
 *
 * The stories run on the six gold fixture companies and one company with
 * missing figures. Each story keeps the sort and the selection in state, so
 * the headers and rows respond as they do on the page. `onSort` and
 * `onSelect` also reach the Actions panel.
 */
const meta: Meta<typeof ScreenerTable> = {
	title: "Screener/ScreenerTable",
	component: ScreenerTable,
	tags: ["autodocs"],
	parameters: {
		layout: "padded",
	},
	args: {
		rows: STORY_SCREENER_ROWS,
		sortConfig: null,
		selectedCik: null,
		onSort: fn(),
		onSelect: fn(),
	},
	argTypes: {
		rows: { control: { disable: true } },
		sortConfig: { control: { disable: true } },
		// The render wrapper reads it once on mount, so a control does nothing.
		selectedCik: { control: { disable: true } },
		onSort: { control: { disable: true } },
		onSelect: { control: { disable: true } },
		className: { control: { disable: true } },
	},
	render: function Render(args) {
		const [sortConfig, setSortConfig] = useState<SortConfig | null>(
			args.sortConfig,
		);
		const [selected, setSelected] = useState(args.selectedCik ?? null);
		const rows = sortConfig
			? sortRows(args.rows, sortConfig.field, sortConfig.direction)
			: args.rows;
		return (
			<ScreenerTable
				{...args}
				rows={rows}
				sortConfig={sortConfig}
				selectedCik={selected}
				onSort={(field) => {
					setSortConfig((previous) => nextSortConfig(previous, field));
					args.onSort(field);
				}}
				onSelect={(cik) => {
					setSelected(cik);
					args.onSelect(cik);
				}}
			/>
		);
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The rows in input order. Amazon's free cash flow reads in `negative`. The
 * last row shows the dimmed dashes of missing figures.
 */
export const Default: Story = {};

/**
 * The name of each sort button holds its visible header, so a reader who
 * speaks the header text finds the button (WCAG 2.5.3, Label in Name).
 */
export const HeadersNameTheirText: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const header = canvas.getAllByRole("rowgroup")[0];

		const expectedResult: string[] = [];

		const result = within(header)
			.getAllByRole("button")
			.filter(
				(button) =>
					!(button.getAttribute("aria-label") ?? "")
						.toLowerCase()
						.includes((button.textContent ?? "").toLowerCase()),
			)
			.map((button) => button.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** Sorted by revenue, highest first. The column takes a light tint. */
export const Sorted: Story = {
	args: { sortConfig: { field: "revenueTtm", direction: "desc" } },
};

/**
 * Microsoft is selected, so its row carries the accent mark on its left edge.
 * The list is sorted by operating margin too, and on the selected row the
 * selection tint wins over the sorted column's tint.
 */
export const Selected: Story = {
	args: {
		selectedCik: "0000789019",
		sortConfig: { field: "operatingMarginTtm", direction: "desc" },
	},
};

/**
 * The switch adds the companies that stopped filing. The last row names its
 * latest filing in place of the quarter end.
 */
export const WithStoppedFiler: Story = {
	args: { rows: [...STORY_SCREENER_ROWS, STOPPED_FILER_SCREENER_ROW] },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "GONE · Last filed 2024-02-02";

		const result = canvas.getByText(/Last filed/).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** No row passes the filters. The table keeps its headers and says so. */
export const Empty: Story = {
	args: { rows: [] },
};

/** The rows are still loading. The table keeps its headers over the brand loader. */
export const Loading: Story = {
	args: { rows: [], loading: true },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = {
			busy: "true",
			loader: "Loading companies",
			noMatches: null,
		};

		const result = {
			busy: canvas.getByRole("table").getAttribute("aria-busy"),
			loader: within(canvas.getByRole("table"))
				.getByRole("status")
				.getAttribute("aria-label"),
			noMatches: canvas.queryByText("No companies match these filters."),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * A tablet width, where the page shows the table and not the cards. The frame
 * is narrower than the table's minimum width, so the table scrolls sideways
 * inside it and the page itself never scrolls sideways.
 */
export const Tablet: Story = {
	globals: { viewport: { value: "tablet", isRotated: false } },
};

/**
 * Two clicks on the Growth header sort the column from the highest growth
 * down. The row without a growth figure sorts last.
 */
export const SortsByColumn: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const header = canvas.getByRole("button", { name: "Revenue growth" });

		const expectedResult = {
			sort: "descending",
			firstRow: "Nvidia Corp",
			lastRow: "Sparse Filings Corp",
		};

		await userEvent.click(header);
		await userEvent.click(header);
		const names = canvas
			.getAllByRole("button", { name: / · / })
			.map((button) => button.querySelector("span")?.textContent);
		const result = {
			sort: header.closest("th")?.getAttribute("aria-sort"),
			firstRow: names[0],
			lastRow: names[names.length - 1],
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Tab to a company button and press Enter. The row becomes the selected row. */
export const SelectsWithKeyboard: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);
		const company = canvas.getByRole("button", { name: /^Microsoft Corp/ });

		const expectedResult = { state: "selected", reported: "0000789019" };

		company.focus();
		await userEvent.keyboard("{Enter}");
		const result = {
			state: company.closest("tr")?.getAttribute("data-state"),
			reported: (args.onSelect as ReturnType<typeof fn>).mock.lastCall?.[0],
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** A click on a number cell selects its row, not only the company button. */
export const SelectsByRowClick: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "0001018724";

		await userEvent.click(canvas.getByText("797.5B"));
		const result = (args.onSelect as ReturnType<typeof fn>).mock.lastCall?.[0];

		await expect(result).toBe(expectedResult);
	},
};
