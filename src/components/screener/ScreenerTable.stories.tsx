import { useState } from "react";

import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, fn, userEvent, within } from "storybook/test";

import {
	STOPPED_FILER_SCREENER_ROW,
	STORY_SCREENER_ROWS,
	makeScreenerRow,
} from "@/test/fixtures/screener/screener-rows";

import { ScreenerTable } from "./ScreenerTable";
import { ALL_COLUMNS } from "./ScreenerTable.logic";
import {
	DEFAULT_SORT,
	EMPTY_FILTERS,
	filterRows,
	nextSortConfig,
	setRange,
	type SortConfig,
	sortRows,
} from "./screener.logic";

/** A made-up company that reports in euros. */
const EURO_ROW = makeScreenerRow({
	cik: "0000000042",
	ticker: "EURO",
	name: "EURO WORKS SE",
	currency: "EUR",
	revenueTtm: 52_000_000_000,
});

/**
 * The screener's results table with the default columns of DESIGN.md §7, one
 * line per company: the ticker in mono, the name, and a note if the company
 * reports in another currency or stopped filing. The first row holds the
 * median of each column. Numbers are right-aligned in mono, and a missing
 * value reads as a dimmed dash. Growth and free cash flow take `positive` or
 * `negative` by sign.
 *
 * The stories run on the six gold fixture companies and one company with
 * missing figures. Each story keeps the sort and the selection in state, so
 * the headers and rows respond as they do on the page. It keeps the ranges of
 * the columns too. The callbacks also reach the Actions panel.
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
		matched: STORY_SCREENER_ROWS,
		companies: STORY_SCREENER_ROWS,
		filters: EMPTY_FILTERS,
		onRangeChange: fn(),
		sortConfig: DEFAULT_SORT,
		selectedCik: null,
		onSort: fn(),
		onSelect: fn(),
	},
	argTypes: {
		columns: { control: { disable: true } },
		rows: { control: { disable: true } },
		matched: { control: { disable: true } },
		companies: { control: { disable: true } },
		filters: { control: { disable: true } },
		onRangeChange: { control: { disable: true } },
		sortConfig: { control: { disable: true } },
		// The render wrapper reads it once on mount, so a control does nothing.
		selectedCik: { control: { disable: true } },
		onSort: { control: { disable: true } },
		onSelect: { control: { disable: true } },
		className: { control: { disable: true } },
	},
	render: function Render(args) {
		const [sortConfig, setSortConfig] = useState<SortConfig>(args.sortConfig);
		const [selected, setSelected] = useState(args.selectedCik ?? null);
		const [filters, setFilters] = useState(args.filters);
		const rows = sortRows(
			filterRows(args.rows, filters),
			sortConfig.field,
			sortConfig.direction,
		);
		return (
			<ScreenerTable
				{...args}
				rows={rows}
				matched={filterRows(args.matched, filters)}
				filters={filters}
				onRangeChange={(field, range) => {
					setFilters((previous) => setRange(previous, field, range));
					args.onRangeChange(field, range);
				}}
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
 * The names from A to Z, as the page opens. Amazon's free cash flow reads
 * in `negative`. SPARSE FILINGS CORP shows the dimmed dashes of missing figures.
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
					!(button.getAttribute("aria-label") ?? button.textContent ?? "")
						.toLowerCase()
						.includes((button.textContent ?? "").toLowerCase()),
			)
			.map((button) => button.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** One row shows, and the medians still cover every company that matches. */
export const MediansCoverEveryMatch: Story = {
	args: {
		rows: STORY_SCREENER_ROWS.slice(0, 1),
		matched: STORY_SCREENER_ROWS,
	},
	play: async ({ canvasElement }) => {
		const medians = within(canvasElement).getByRole("row", {
			name: /^Median/,
		});

		const expectedResult = "+20.1%";

		const result = within(medians).getAllByRole("cell")[1].textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Sorted by net debt, lowest first. The column takes a light tint, and the arrow names the order. */
export const Sorted: Story = {
	args: { sortConfig: { field: "netDebt", direction: "asc" } },
};

/**
 * Microsoft is selected, so its row carries the accent mark on its left edge.
 * On this row, the selection fill replaces the tint of the sorted column.
 */
export const Selected: Story = {
	args: {
		selectedCik: "0000789019",
		sortConfig: { field: "operatingMarginTtm", direction: "desc" },
	},
};

/** A company that stopped filing names the year of its latest filing after its name. */
export const WithStoppedFiler: Story = {
	args: {
		rows: [...STORY_SCREENER_ROWS, STOPPED_FILER_SCREENER_ROW],
		matched: [...STORY_SCREENER_ROWS, STOPPED_FILER_SCREENER_ROW],
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "stopped 2024";

		const result = canvas.getByText(/^stopped/).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** A company that reports in a currency other than US dollars has the currency after its name. */
export const WithForeignCurrency: Story = {
	args: {
		rows: [...STORY_SCREENER_ROWS, EURO_ROW],
		matched: [...STORY_SCREENER_ROWS, EURO_ROW],
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = true;

		const result = canvas.queryByText("EUR") !== null;

		await expect(result).toBe(expectedResult);
	},
};

/** A pointer on a company in another currency marks no place in the distributions of money. */
export const PointerMarksNoOtherCurrency: Story = {
	args: WithForeignCurrency.args,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = 0;

		await userEvent.hover(canvas.getByRole("button", { name: /EURO WORKS/ }));
		const result = canvasElement.querySelectorAll(
			'[data-slot="distribution-mark"]',
		).length;

		await expect(result).toBe(expectedResult);
	},
};

/** No row passes the filters. The table keeps its headers and says so. */
export const Empty: Story = {
	args: { rows: [], matched: [] },
};

/** The rows are still loading. The table keeps its headers over the brand loader. */
export const Loading: Story = {
	args: { rows: [], matched: [], loading: true },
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
			noMatches: canvas.queryByText("No company meets every filter."),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * A tablet width, where the page shows the table and not the list. The frame
 * is narrower than the table's minimum width, so the table scrolls sideways
 * inside it and the page itself never scrolls sideways. The company column
 * stays at the left edge of the frame.
 */
export const Tablet: Story = {
	globals: { viewport: { value: "tablet", isRotated: false } },
	play: async ({ canvasElement }) => {
		const table = within(canvasElement).getByRole("table");
		const frame = table.parentElement as HTMLElement;
		const company = within(table).getByRole("columnheader", {
			name: "Company",
		});

		const expectedResult = { scrolled: true, distanceFromFrame: 0 };

		frame.scrollLeft = 200;
		const result = {
			scrolled: frame.scrollLeft > 0,
			distanceFromFrame: Math.round(
				company.getBoundingClientRect().left -
					frame.getBoundingClientRect().left,
			),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * One click on the Growth header sorts the column from the highest growth
 * down. The row without a growth figure sorts last.
 */
export const SortsByColumn: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const header = canvas.getByRole("button", { name: "Revenue growth" });

		const expectedResult = {
			sort: "descending",
			firstRow: "NVIDIA CORP",
			lastRow: "SPARSE FILINGS CORP",
		};

		await userEvent.click(header);
		const names = canvas
			.getAllByRole("button")
			.filter(
				(button) =>
					button.getAttribute("aria-haspopup") === "dialog" &&
					button.closest("tbody") !== null,
			)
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
		const company = canvas.getByRole("button", { name: /^MICROSOFT CORP/ });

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

/** A drag across the bars of a column sets its range, and the button under the bars names it. */
export const DragFiltersByColumn: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const bars = canvas.getByRole("img", {
			name: /^Distribution of Operating margin/,
		});

		const expectedResult = "Operating margin, range: ≥ 25%";

		const { left, width, top } = bars.getBoundingClientRect();
		const at = (share: number) => ({
			pointerId: 1,
			clientX: left + width * share,
			clientY: top + 10,
		});
		fireEvent.pointerDown(bars, at(0.4));
		fireEvent.pointerMove(bars, at(0.73));
		fireEvent.pointerUp(bars, at(0.73));
		const result = (
			await canvas.findByRole("button", { name: /^Operating margin, range: ≥/ })
		).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** The pointer on a row marks the value of that company in each distribution. NVIDIA has the highest operating margin, and Amazon the lowest. */
export const PointerMarksTheCompany: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const marks = () => [
			...canvasElement.querySelectorAll<HTMLElement>(
				'[data-slot="distribution-mark"]',
			),
		];

		const expectedResult = { before: 0, on: 9, higher: true };

		const before = marks().length;
		await userEvent.hover(canvas.getByRole("button", { name: /AMAZON/ }));
		const amazon = Number.parseFloat(marks()[3].style.left);
		await userEvent.hover(canvas.getByRole("button", { name: /NVIDIA/ }));
		const nvidia = Number.parseFloat(marks()[3].style.left);
		const result = { before, on: marks().length, higher: nvidia > amazon };

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * The button under the bars opens the larger distribution. The fields "From"
 * and "To" set the range with the keyboard.
 */
export const KeyboardSetsTheRange: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);

		const expectedResult = ["operatingMarginTtm", { min: 0.4, max: null }];

		canvas
			.getByRole("button", { name: "Operating margin, range: Any" })
			.focus();
		await userEvent.keyboard("{Enter}");
		(await page.findByRole("textbox", { name: "From" })).focus();
		await userEvent.keyboard("40{Enter}");
		const result = (args.onRangeChange as ReturnType<typeof fn>).mock.lastCall;

		await expect(result).toEqual(expectedResult);
	},
};

/** The larger distribution names values under its bars, and how many companies report the figure. */
export const LargerDistribution: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);

		const expectedResult = {
			bars: 1,
			lowestValue: 1,
			coverage: "6 of 7 companies report it in US dollars.",
		};

		await userEvent.click(
			canvas.getByRole("button", { name: "Net debt, range: Any" }),
		);
		const menu = within(await page.findByRole("dialog"));
		const result = {
			bars: menu.queryAllByRole("img", { name: /^Distribution of Net debt/ })
				.length,
			lowestValue: menu.queryAllByText("−10B").length,
			coverage: menu.getByText(/report it/).textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** While the rows load, the distributions take no pointer and the buttons under them are out of use. */
export const LoadingTakesNoDrag: Story = {
	args: { rows: [], matched: [], companies: [], loading: true },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = { pointer: "none", disabled: true };

		const result = {
			pointer: getComputedStyle(
				canvas.getByRole("img", { name: /^Distribution of Net debt/ }),
			).pointerEvents,
			disabled: canvas.getByRole<HTMLButtonElement>("button", {
				name: "Net debt, range: Any",
			}).disabled,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The name of a column header is the name of its column only, because a screen reader reads it with each cell. */
export const HeaderNameLeavesOutTheBars: Story = {
	play: async ({ canvasElement }) => {
		const header = within(canvasElement).getAllByRole("columnheader")[1];

		const expectedResult = "Revenue";

		await expect(header).toHaveAccessibleName(expectedResult);
	},
};

/** Every number column. The table scrolls sideways in its frame. */
export const EveryColumn: Story = { args: { columns: ALL_COLUMNS } };

/** The reader turned every number column off. The company column stays. */
export const NoNumberColumn: Story = { args: { columns: [] } };
