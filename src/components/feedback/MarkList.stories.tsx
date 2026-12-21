import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";

import type { DraftMark } from "@/lib/feedback/marks";

import { MarkList } from "./MarkList";

const MARKS: readonly DraftMark[] = [
	{
		id: "mark-1",
		page: "/companies/AAPL/financials",
		value: "221.0",
		selector: "tbody > tr:nth-of-type(2) > td:nth-of-type(5)",
		label: "Cost of revenue, FY2025",
		note: "The 10-K lists 210.4 for this year.",
	},
	{
		id: "mark-2",
		page: "/companies/AAPL/financials",
		value: "",
		selector: "section:nth-of-type(2) svg",
		label: "2.2 Total revenue",
		note: "The 2023 bar shows twice.",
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
 * its number, where it sits, its value, and what the visitor expected.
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

/** Two marks: one on a table cell, one on a chart with no text of its own. */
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
