import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, userEvent, within } from "storybook/test";

import { useSeriesFocus } from "./series-focus";
import { SeriesLegend } from "./series-legend";

const ENTRIES = [
	{ key: "revenue", name: "Revenue", color: "var(--chart-1)" },
	{ key: "net-income", name: "Net income", color: "var(--chart-2)" },
	{ key: "free-cash-flow", name: "Free cash flow", color: "var(--chart-3)" },
];

const meta: Meta<typeof SeriesLegend> = {
	title: "Components/Chart/SeriesLegend",
	component: SeriesLegend,
	args: { entries: ENTRIES },
};

export default meta;
type Story = StoryObj<typeof SeriesLegend>;

/** The legend of a bar chart: a square swatch per series. */
export const Bars: Story = { args: { mark: "bar" } };

/** The legend of a line chart: a short line per series. */
export const Lines: Story = { args: { mark: "line" } };

/** The legend of a bar chart in the light theme. */
export const BarsLight: Story = { ...Bars, globals: { theme: "light" } };

/** Entries with a figure: the latest value of each line in large mono, as the headline of a card. */
export const WithFigures: Story = {
	args: {
		mark: "line",
		entries: [
			{ ...ENTRIES[0], figure: "$94.9B" },
			{ ...ENTRIES[1], figure: "$12.9B" },
		],
	},
};

/** An entry after the series that names no series, such as "Derived quarter". */
export const WithExtraEntry: Story = {
	args: {
		mark: "bar",
		children: (
			<li className="flex items-center gap-1.5">
				<span aria-hidden="true" className="size-2.5 border border-border" />
				Derived quarter
			</li>
		),
	},
};

/** A legend whose entries focus their series. */
function FocusLegend() {
	const focus = useSeriesFocus(ENTRIES.map(({ key }) => key));
	return (
		<div className="grid gap-2">
			<SeriesLegend entries={ENTRIES} mark="line" focus={focus} />
			<output className="text-xs">{focus.focus.join(",") || "none"}</output>
		</div>
	);
}

/** Reads the focus that the story prints under the legend. */
function focusOf(canvasElement: HTMLElement): string {
	return canvasElement.querySelector("output")?.textContent ?? "";
}

/**
 * Each entry is a toggle. A click focuses "Revenue", and a second click adds
 * "Net income". The pressed entries take a `muted` fill.
 */
export const ClickToFocus: Story = {
	render: () => <FocusLegend />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const expectedResult = "revenue,net-income";

		await userEvent.click(canvas.getByRole("button", { name: "Revenue" }));
		await userEvent.click(canvas.getByRole("button", { name: "Net income" }));
		const result = focusOf(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/** Two focused entries in the light theme. */
export const ClickToFocusLight: Story = {
	...ClickToFocus,
	globals: { theme: "light" },
};

/** `Enter` and `Space` toggle an entry, and `Escape` clears the focus. */
export const Keyboard: Story = {
	render: () => <FocusLegend />,
	play: async ({ canvasElement, step }) => {
		await step("Enter focuses the first entry", async () => {
			const expectedResult = "revenue";

			await userEvent.tab();
			await userEvent.keyboard("{Enter}");
			const result = focusOf(canvasElement);

			await expect(result).toBe(expectedResult);
		});
		await step("Space on the next entry adds it", async () => {
			const expectedResult = "revenue,net-income";

			await userEvent.tab();
			await userEvent.keyboard(" ");
			const result = focusOf(canvasElement);

			await expect(result).toBe(expectedResult);
		});
		await step("Escape clears the focus", async () => {
			const expectedResult = "none";

			await userEvent.keyboard("{Escape}");
			const result = focusOf(canvasElement);

			await expect(result).toBe(expectedResult);
		});
	},
};

/** The Escape that clears the focus does nothing else on the page, such as leave feedback mode. */
export const EscapeStaysWithTheFocus: Story = {
	render: () => <FocusLegend />,
	play: async ({ canvasElement }) => {
		const entry = within(canvasElement).getByRole("button", {
			name: "Revenue",
		});
		await userEvent.click(entry);

		const expectedResult = { clears: true, clearsAgain: false };

		const result = {
			clears: !fireEvent.keyDown(entry, { key: "Escape" }),
			clearsAgain: !fireEvent.keyDown(entry, { key: "Escape" }),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * "Show all" follows the last entry while a focus holds, and clears it. The
 * keyboard focus then moves to the list, so the next `Tab` stays in the legend.
 */
export const ShowAll: Story = {
	render: () => <FocusLegend />,
	play: async ({ canvasElement, step }) => {
		const canvas = within(canvasElement);
		await step("Show all clears the focus and hides itself", async () => {
			const expectedResult = null;

			await userEvent.click(canvas.getByRole("button", { name: "Revenue" }));
			await userEvent.click(canvas.getByRole("button", { name: "Show all" }));
			const result = canvas.queryByRole("button", { name: "Show all" });

			await expect(result).toBe(expectedResult);
		});
		await step("The keyboard focus moves to the list", async () => {
			const expectedResult = canvasElement.querySelector(
				'[data-slot="series-legend"]',
			);

			const result = document.activeElement;

			await expect(result).toBe(expectedResult);
		});
	},
};
