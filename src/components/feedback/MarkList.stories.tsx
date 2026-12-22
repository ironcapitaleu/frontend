import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";

import type { DraftMark } from "@/lib/feedback/marks";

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
		page: "/companies/AAPL/financials",
		seen: "dark theme, 1280 × 800 window, 2026-12-21T22:45:00.000Z",
		value: "",
		selector: "section:nth-of-type(3)",
		label: "3.1 Cash flow",
		name: "",
		kind: "idea",
		note: "Show the free cash flow per share here.",
		image: null,
		area: null,
	},
];

/** Holds the marks, as the feedback panel does. */
function MarkListDemo({
	initial,
	onMark,
}: {
	initial: readonly DraftMark[];
	onMark: () => void;
}) {
	const [marks, setMarks] = useState(initial);
	return (
		<div className="max-w-md p-6">
			<MarkList marks={marks} onMark={onMark} onChange={setMarks} />
		</div>
	);
}

/**
 * The marks of a report in the feedback panel. The button starts feedback mode. Each mark shows
 * its number, its kind, its title, and the note of the visitor.
 */
const meta: Meta<typeof MarkListDemo> = {
	title: "Feedback/MarkList",
	component: MarkListDemo,
	args: { initial: [], onMark: fn() },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** No marks yet: a hint and the button "Mark on the page". */
export const Empty: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", { name: "Mark on the page" }),
		);
		await expect(args.onMark).toHaveBeenCalled();
	},
};

/**
 * One mark of each kind: a table cell with the screenshot of its crop, and two charts with no text
 * and no screenshot of its own.
 */
export const WithMarks: Story = {
	args: { initial: MARKS },
};

/** The remove button takes a mark out of the list. */
export const RemoveAMark: Story = {
	args: { initial: MARKS },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", { name: "Remove mark 1" }),
		);
		await expect(
			canvas.queryByText("The 10-K lists 210.4 for this year."),
		).toBeNull();
	},
};
