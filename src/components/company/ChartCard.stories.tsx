import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { Button } from "@/components/ui/button";
import { VIEWPORTS } from "@/test/viewports";
import { ChartCard, type ChartSeriesProps } from "./ChartCard";
import { TALL_BUTTON } from "./cardControls";
import { PeriodLineChart } from "./PeriodLineChart";
import { SaveImageButton } from "./SaveImageButton";

const percent = (value: number) => `${value.toFixed(1)}%`;
const billions = (value: number) => `$${(value / 1e9).toFixed(1)}B`;

/** The R&D share of revenue over seven fiscal years, oldest first. */
const ANNUAL: ChartSeriesProps = {
	periods: [2020, 2021, 2022, 2023, 2024, 2025, 2026].map((year) => ({
		label: `FY${year}`,
		end: `${year}-09-26`,
	})),
	series: [
		{
			key: "share",
			name: "R&D share of revenue",
			points: [6.8, 6.0, 6.7, 7.8, 8.0, 8.3, 9.6].map((value) => ({ value })),
			format: percent,
		},
	],
};

/** The same years, with the R&D spend and the revenue as two more series. FY2023 has no R&D spend. */
const MISSING_VALUE: ChartSeriesProps = {
	periods: ANNUAL.periods,
	series: [
		...ANNUAL.series,
		{
			key: "rnd",
			name: "R&D",
			points: [18.8, 21.9, 26.3, null, 31.4, 34.6, 40.1].map((value) => ({
				value: value === null ? null : value * 1e9,
			})),
			format: billions,
		},
		{
			key: "revenue",
			name: "Revenue",
			points: [274.5, 365.8, 394.3, 383.3, 391.0, 416.2, 418.0].map(
				(value) => ({ value: value * 1e9 }),
			),
			format: billions,
		},
	],
};

/** Four quarters of R&D spend. Q4 FY2025 is derived: the year minus three quarters. */
const DERIVED_QUARTER: ChartSeriesProps = {
	periods: [
		{ label: "Q1 FY2025", end: "2024-12-28" },
		{ label: "Q2 FY2025", end: "2025-03-29" },
		{ label: "Q3 FY2025", end: "2025-06-28" },
		{ label: "Q4 FY2025", end: "2025-09-27" },
	],
	series: [
		{
			key: "rnd",
			name: "R&D",
			points: [
				{ value: 8.3e9 },
				{ value: 8.6e9 },
				{ value: 8.9e9 },
				{ value: 8.8e9, derived: true },
			],
			format: billions,
		},
	],
};

/** A stand-in for the plot, since the card draws no chart of its own. */
const chart = (
	<div
		role="img"
		aria-label="R&D share of revenue, FY2020 to FY2026"
		className="h-40 rounded-sm bg-muted"
	/>
);

/** The card of a chart, with the "Data" button that swaps the chart for a table. */
const meta: Meta<typeof ChartCard> = {
	title: "Company/ChartCard",
	component: ChartCard,
	tags: ["autodocs"],
	parameters: { viewport: { options: VIEWPORTS } },
	args: {
		number: "1.7",
		title: "Research and Development",
		caption: "FY2020 to FY2026 · Percent of revenue",
		chart,
		data: ANNUAL,
	},
};

export default meta;
type Story = StoryObj<typeof ChartCard>;

/** Presses the "Data" button and returns the table that replaces the chart. */
async function openTable(canvasElement: HTMLElement) {
	const canvas = within(canvasElement);
	await userEvent.click(canvas.getByRole("button", { name: "Data" }));
	return canvas.findByRole("table");
}

/** Play test: the card shows the chart, and the "Data" button is not pressed. */
export const ChartView: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "false";

		const result = within(canvasElement)
			.getByRole("button", { name: "Data" })
			.getAttribute("aria-pressed");

		await expect(result).toBe(expectedResult);
	},
};

/** The chart view in the dark theme. */
export const ChartViewDark: Story = {
	...ChartView,
	globals: { theme: "dark" },
};

/**
 * Play test: pressing "Data" shows the table, newest year first, and the
 * pressed button reads "Chart".
 */
export const TableView: Story = {
	play: async ({ canvasElement, step }) => {
		const table = await openTable(canvasElement);

		await step("the columns run newest first", async () => {
			const expectedResult = [
				"Series",
				"FY2026",
				"FY2025",
				"FY2024",
				"FY2023",
				"FY2022",
				"FY2021",
				"FY2020",
			];

			const result = within(table)
				.getAllByRole("columnheader")
				.map((header) => header.textContent);

			await expect(result).toEqual(expectedResult);
		});

		await step("the pressed button reads Chart", async () => {
			const expectedResult = "true";

			const result = within(canvasElement)
				.getByRole("button", { name: "Chart" })
				.getAttribute("aria-pressed");

			await expect(result).toBe(expectedResult);
		});
	},
};

/** The table view in the dark theme. */
export const TableViewDark: Story = {
	...TableView,
	globals: { theme: "dark" },
};

/**
 * Play test: FY2023 has no R&D spend, so its cell shows a dimmed `—` that a
 * screen reader skips, and reads "no value" in its place.
 */
export const MissingValue: Story = {
	args: {
		caption: "FY2020 to FY2026 · Percent of revenue and USD",
		data: MISSING_VALUE,
	},
	play: async ({ canvasElement, step }) => {
		const table = await openTable(canvasElement);
		const row = within(table)
			.getByRole("rowheader", { name: "R&D" })
			.closest("tr") as HTMLTableRowElement;
		const cell = within(row).getAllByRole("cell")[3];

		await step("a screen reader skips the dash", async () => {
			const expectedResult = "true";

			const result = within(cell).getByText("—").getAttribute("aria-hidden");

			await expect(result).toBe(expectedResult);
		});

		await step("only a screen reader reads no value", async () => {
			const expectedResult = true;

			const result = within(cell)
				.getByText("no value")
				.classList.contains("sr-only");

			await expect(result).toBe(expectedResult);
		});
	},
};

/** The missing value in the dark theme. */
export const MissingValueDark: Story = {
	...MissingValue,
	globals: { theme: "dark" },
};

/**
 * Play test: a note under the chart names the stock split behind the values,
 * and it stays under the table when the reader presses "Data".
 */
export const WithNote: Story = {
	args: {
		number: "1.6",
		title: "Common Shares Outstanding",
		caption:
			"Every balance sheet date, Q3 FY2014 to Q4 FY2026 · shares, adjusted for stock splits",
		note: "Values before the 4-for-1 split of 2020 are restated on the new basis.",
	},
	play: async ({ canvasElement }) => {
		const table = await openTable(canvasElement);
		const note = within(canvasElement).getByText(
			"Values before the 4-for-1 split of 2020 are restated on the new basis.",
		);

		const expectedResult = Node.DOCUMENT_POSITION_FOLLOWING;

		const result =
			table.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING;

		await expect(result).toBe(expectedResult);
	},
};

/** The note in the dark theme. */
export const WithNoteDark: Story = {
	...WithNote,
	globals: { theme: "dark" },
};

/** Play test: a chart with no periods brings its own `table`, and "Data" shows it. */
export const OwnTable: Story = {
	args: {
		title: "Revenue Flow",
		caption: "FY2026 · USD",
		data: undefined,
		chart: <p>The chart</p>,
		table: (
			<table aria-label="Revenue flow">
				<tbody>
					<tr>
						<th scope="row">Total revenue</th>
						<td>$478.8B</td>
					</tr>
				</tbody>
			</table>
		),
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "Total revenue";

		await userEvent.click(canvas.getByRole("button", { name: "Data" }));
		const result = canvas.getByRole("rowheader").textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a card whose `table` is `null` has no "Data" button. */
export const NoTable: Story = {
	args: {
		title: "Revenue Flow",
		caption: "FY2026 · USD",
		data: undefined,
		chart: <p>This chart needs two or more segments.</p>,
		table: null,
	},
	play: async ({ canvasElement }) => {
		const expectedResult = null;

		const result = within(canvasElement).queryByRole("button", {
			name: "Data",
		});

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: the "?" after the title opens the explainer under the caption. */
export const WithExplainer: Story = {
	args: {
		explainer:
			"The share of revenue that the company spends on research and development in each fiscal year.",
	},
	play: async ({ canvasElement }) => {
		const button = within(canvasElement).getByRole("button", {
			name: /^What .* shows$/,
		});

		const expectedResult = false;

		await userEvent.click(button);
		const result = canvasElement
			.querySelector(
				`#${CSS.escape(button.getAttribute("aria-controls") ?? "")} > div`,
			)
			?.hasAttribute("inert");

		await expect(result).toBe(expectedResult);
	},
};

/** The explainer in the dark theme. */
export const WithExplainerDark: Story = {
	...WithExplainer,
	globals: { theme: "dark" },
};

/**
 * Play test: the derived Q4 FY2025 comes first, takes a dotted underline, and
 * reads ", derived" to a screen reader.
 */
export const DerivedQuarter: Story = {
	args: {
		title: "Research and Development Spend",
		caption: "Q1 FY2025 to Q4 FY2025 · USD",
		data: DERIVED_QUARTER,
	},
	play: async ({ canvasElement, step }) => {
		const table = await openTable(canvasElement);
		const cell = within(table).getAllByRole("cell")[0];

		await step("the derived quarter comes first", async () => {
			const expectedResult = "Q4 FY2025";

			const result = within(table).getAllByRole("columnheader")[1].textContent;

			await expect(result).toBe(expectedResult);
		});

		await step("the derived value takes a dotted underline", async () => {
			const expectedResult = "dotted";

			const result = getComputedStyle(
				within(cell).getByText("$8.8B"),
			).textDecorationStyle;

			await expect(result).toBe(expectedResult);
		});

		await step("a screen reader reads derived", async () => {
			const expectedResult = "$8.8B, derived";

			const result = cell.textContent;

			await expect(result).toBe(expectedResult);
		});
	},
};

/** The derived quarter in the dark theme. */
export const DerivedQuarterDark: Story = {
	...DerivedQuarter,
	globals: { theme: "dark" },
};

/** Play test: on a phone, the first column of the table stays fixed. */
export const TableViewPhone: Story = {
	args: { data: MISSING_VALUE },
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const table = await openTable(canvasElement);

		const expectedResult = "sticky";

		const result = getComputedStyle(
			within(table).getByRole("rowheader", { name: "R&D" }),
		).position;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: on a desktop, the first column of the table does not stay fixed. */
export const TableViewDesktop: Story = {
	args: { data: MISSING_VALUE },
	globals: { viewport: { value: "desktop", isRotated: false } },
	play: async ({ canvasElement }) => {
		const table = await openTable(canvasElement);

		const expectedResult = "static";

		const result = getComputedStyle(
			within(table).getByRole("rowheader", { name: "R&D" }),
		).position;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: the card holds the legend focus for its chart and its table. A
 * click on "Revenue" fades the other series. The table then mutes their rows,
 * and the focus holds when the chart returns.
 */
export const FocusThroughTable: Story = {
	args: {
		data: MISSING_VALUE,
		chart: <PeriodLineChart {...MISSING_VALUE} label="R&D and revenue" />,
	},
	play: async ({ canvasElement, step }) => {
		const canvas = within(canvasElement);
		await step("The table mutes the rows of the faded series", async () => {
			const expectedResult = ["R&D share of revenue", "R&D"];

			await userEvent.click(canvas.getByRole("button", { name: "Revenue" }));
			const table = await openTable(canvasElement);
			const result = [...table.querySelectorAll("tr[data-faded]")].map(
				(row) => row.querySelector("th")?.textContent,
			);

			await expect(result).toEqual(expectedResult);
		});
		await step("The focus holds when the chart returns", async () => {
			const expectedResult = "true";

			await userEvent.click(canvas.getByRole("button", { name: "Chart" }));
			const result = canvas
				.getByRole("button", { name: "Revenue" })
				.getAttribute("aria-pressed");

			await expect(result).toBe(expectedResult);
		});
	},
};

/** Play test: at 390 px, "Data", "Facts", and "Save as image" share one line, and the icon is at least 44 px wide. */
export const ThreeControlsOnPhone: Story = {
	globals: { viewport: { value: "phone", isRotated: false } },
	args: {
		actions: (
			<>
				<Button variant="outline" size="sm" className={TALL_BUTTON}>
					Facts
				</Button>
				<SaveImageButton image={async () => <p>Picture</p>} fileName="a.png" />
			</>
		),
	},
	play: async ({ canvasElement }) => {
		const expectedResult = {
			names: ["Data", "Facts", "Save as image"],
			lines: 1,
			iconIsWide: true,
		};

		const buttons = [
			...canvasElement.querySelectorAll<HTMLElement>(
				'[data-slot="card-action"] button',
			),
		].sort(
			(first, second) =>
				first.getBoundingClientRect().left -
				second.getBoundingClientRect().left,
		);
		const tops = buttons.map((button) => button.getBoundingClientRect().top);
		const result = {
			names: buttons.map(
				(button) => button.getAttribute("aria-label") ?? button.textContent,
			),
			lines: new Set(tops.map(Math.round)).size,
			iconIsWide: (buttons.at(-1)?.getBoundingClientRect().width ?? 0) >= 44,
		};

		await expect(result).toEqual(expectedResult);
	},
};
