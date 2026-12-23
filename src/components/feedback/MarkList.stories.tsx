import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";

import type { DraftMark } from "@/lib/feedback/marks";
import {
	fontSizeOf,
	ON_A_PHONE,
	ON_A_WIDE_TOUCH_SCREEN,
} from "@/test/touchScreens";

import { MarkList } from "./MarkList";

/** A stand-in for the screenshot of a mark: a value with an outline, as the crop draws it. */
const CROP = new Blob(
	[
		'<svg xmlns="http://www.w3.org/2000/svg" width="320" height="160" viewBox="0 0 320 160"><rect width="320" height="160" fill="#111"/><text x="210" y="88" fill="#eee" font-family="monospace" font-size="22" text-anchor="end">221.0</text><rect x="110" y="60" width="120" height="40" fill="none" stroke="#eee" stroke-width="3"/></svg>',
	],
	{ type: "image/svg+xml" },
);

const MARKS: readonly DraftMark[] = [
	{
		id: "mark-1",
		page: "/companies/AAPL/financials",
		seen: "dark theme, 1280 × 800 window, 2026-12-21T22:45:00.000Z",
		value: "221.0",
		selector: "tbody > tr:nth-of-type(2) > td:nth-of-type(5)",
		label: "Cost of revenue, FY2025",
		name: "",
		kind: "looks-wrong",
		note: "The 10-K lists 210.4 for this year.",
		image: CROP,
		area: null,
	},
	{
		id: "mark-2",
		page: "/companies/AAPL/financials",
		seen: "dark theme, 1280 × 800 window, 2026-12-21T22:45:00.000Z",
		value: "",
		selector: "section:nth-of-type(2) svg",
		label: "2.2 Total revenue",
		name: "The bars",
		kind: "broke",
		note: "The 2023 bar shows twice.",
		image: null,
		area: null,
	},
	{
		id: "mark-3",
		page: "/screener",
		seen: "dark theme, 1280 × 800 window, 2026-12-21T22:45:00.000Z",
		value: "",
		selector: "section:nth-of-type(3)",
		label: "",
		name: "",
		kind: "idea",
		note: "Let me save these filters.",
		image: null,
		area: null,
	},
];

/** Holds the marks, as the feedback panel does. */
function MarkListDemo({ initial }: { initial: readonly DraftMark[] }) {
	const [marks, setMarks] = useState(initial);
	return (
		<div className="max-w-md p-6">
			<MarkList marks={marks} onChange={setMarks} />
		</div>
	);
}

/**
 * The marks of a report in the feedback panel, grouped by page. Each mark shows its screenshot, the
 * icon of its kind, its name, and the note of the visitor. A click on the name renames the mark.
 */
const meta: Meta<typeof MarkListDemo> = {
	title: "Feedback/MarkList",
	component: MarkListDemo,
	args: { initial: MARKS },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** One mark of each kind on two pages. The first has a screenshot, and the last has no name. */
export const WithMarks: Story = {};

/** On a phone the notes wrap, and a long name stays on one line. */
export const OnAPhone: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/**
 * Play test: on a phone, the name of a mark has 18 px, so iOS Safari does not zoom in on a tap.
 */
export const NameHasLargeTextOnAPhone: Story = {
	...ON_A_PHONE,
	play: async ({ canvasElement }) => {
		const field = within(canvasElement).getAllByRole("textbox")[0];

		const expectedResult = 18;

		const result = fontSizeOf(field);

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: on a touch screen wider than 768 px, such as a large phone in
 * landscape, the name of a mark has 18 px.
 */
export const NameHasLargeTextOnAWideTouchScreen: Story = {
	...NameHasLargeTextOnAPhone,
	...ON_A_WIDE_TOUCH_SCREEN,
};

/** The name takes the whole row, so it is cut only when the row is full. */
export const NameFillsTheRow: Story = {
	play: async ({ canvasElement }) => {
		const name = within(canvasElement).getByLabelText("Name of mark 2");
		const row = name.closest("div");
		await expect(name.getBoundingClientRect().right).toBeCloseTo(
			row?.getBoundingClientRect().right ?? 0,
			0,
		);
	},
};

/** The visitor clicks the name of a mark and types another. */
export const RenameAMark: Story = {
	play: async ({ canvasElement }) => {
		const name = within(canvasElement).getByLabelText("Name of mark 2");
		await userEvent.clear(name);
		await userEvent.type(name, "Double bar{Enter}");
		await expect(name).toHaveValue("Double bar");
	},
};

/** An empty name gives the mark its first title back when the visitor leaves the field. */
export const ClearAName: Story = {
	play: async ({ canvasElement }) => {
		const name = within(canvasElement).getByLabelText("Name of mark 2");
		await userEvent.clear(name);
		await userEvent.tab();
		await expect(name).toHaveValue("2.2 Total revenue");
	},
};

/** The remove button takes a mark out of the list. */
export const RemoveAMark: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", {
				name: "Remove mark 1, Cost of revenue, FY2025 · 221.0",
			}),
		);
		await expect(
			canvas.queryByText("The 10-K lists 210.4 for this year."),
		).toBeNull();
	},
};
