import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";

import { type DraftMark, markName } from "@/lib/feedback/marks";
import { alwaysShootingCamera } from "@/test/fixtures/feedback/mark-camera";

import { FeedbackMode } from "./FeedbackMode";

/** A small statement table, so the stories have values to mark. */
function DemoPage() {
	return (
		<section className="flex flex-col gap-4 p-8">
			<h2 className="font-classic text-xl">2.1 Income Statement</h2>
			<a href="#elsewhere" className="text-sm underline">
				Balance sheet
			</a>
			<table className="w-full max-w-xl text-sm">
				<thead>
					<tr className="border-b border-border">
						<th className="py-2 text-left font-normal">USD billions</th>
						<th className="py-2 text-right font-monospace">FY2024</th>
						<th className="py-2 text-right font-monospace">FY2025</th>
					</tr>
				</thead>
				<tbody>
					<tr>
						<td className="py-2">Total revenue</td>
						<td className="py-2 text-right font-monospace">391.0</td>
						<td className="py-2 text-right font-monospace">416.2</td>
					</tr>
					<tr>
						<td className="py-2">Cost of revenue</td>
						<td className="py-2 text-right font-monospace">210.4</td>
						<td className="py-2 text-right font-monospace">221.0</td>
					</tr>
				</tbody>
			</table>
			<svg width="120" height="64" aria-label="Total revenue">
				<rect
					{...markName("$416.2B", "Total revenue, FY2025")}
					x="10"
					y="4"
					width="32"
					height="60"
					className="fill-chart-1"
				/>
			</svg>
		</section>
	);
}

/** Holds the marks, as the feedback panel does. */
function FeedbackModeDemo({ onDone }: { onDone: () => void }) {
	const [marks, setMarks] = useState<readonly DraftMark[]>([]);
	return (
		<>
			<DemoPage />
			<FeedbackMode
				marks={marks}
				onChange={setMarks}
				onDone={onDone}
				onCapture={() => {}}
				camera={alwaysShootingCamera}
			/>
		</>
	);
}

/**
 * Feedback mode: the visitor clicks a value to mark it, or drags across an area with a mouse, and
 * says what they expected. A click on
 * the page marks and does nothing else. The bar at the bottom counts the marks and leads back to
 * the report.
 */
const meta: Meta<typeof FeedbackModeDemo> = {
	title: "Feedback/FeedbackMode",
	component: FeedbackModeDemo,
	parameters: {
		layout: "fullscreen",
		docs: { story: { inline: false, iframeHeight: 480 } },
	},
	args: { onDone: fn() },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** The mode as it starts: no marks yet, and the bar asks for a click. */
export const Default: Story = {};

/** A click on a cell opens the composer, and Save adds the mark to the bar's count. */
export const MarkAValue: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("221.0"));
		await userEvent.type(page.getByLabelText("What did you expect?"), "210.4");
		await userEvent.click(page.getByRole("button", { name: "Save" }));
		await expect(page.getByText("1 mark")).toBeVisible();
	},
};

/** A press with a mouse marks at its release, so a chart that draws its bar again at the press still gets the mark. */
export const MarkARedrawnBar: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const bar = canvasElement.ownerDocument.querySelector("rect");
		bar?.dispatchEvent(press("pointerdown", bar));
		bar?.replaceWith(bar.cloneNode());
		canvasElement.ownerDocument.body.dispatchEvent(
			press("pointerup", canvasElement.ownerDocument.body),
		);
		await expect(
			await page.findByText("Mark 1 · Total revenue, FY2025"),
		).toBeVisible();
	},
};

/** A drag across cells marks the area, and the mark lists the values inside it. */
export const DragAcrossAnArea: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const first = page.getByText("391.0").getBoundingClientRect();
		const last = page.getByText("221.0").getBoundingClientRect();
		const body = canvasElement.ownerDocument.body;
		body.dispatchEvent(
			press("pointerdown", body, first.left - 4, first.top - 4),
		);
		body.dispatchEvent(
			press("pointermove", body, last.right + 4, last.bottom + 4),
		);
		body.dispatchEvent(
			press("pointerup", body, last.right + 4, last.bottom + 4),
		);
		await expect(
			await page.findByText("391.0, 416.2, 210.4, 221.0"),
		).toBeVisible();
	},
};

/** A pointer event of a mouse at a place on the screen. */
function press(
	type: string,
	target: Element,
	clientX = target.getBoundingClientRect().left + 1,
	clientY = target.getBoundingClientRect().top + 1,
): PointerEvent {
	return new PointerEvent(type, {
		bubbles: true,
		cancelable: true,
		pointerType: "mouse",
		clientX,
		clientY,
	});
}

/** A click on a second value keeps the note the visitor typed for the first. */
export const KeepTypedNote: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("221.0"));
		await userEvent.type(page.getByLabelText("What did you expect?"), "210.4");
		await userEvent.click(page.getByText("416.2"));
		await expect(page.getByLabelText("What did you expect?")).toHaveValue(
			"210.4",
		);
	},
};

/** A click held back by a typed note moves the focus to the note, so the visitor sees what waits. */
export const FocusTypedNote: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("221.0"));
		await userEvent.type(page.getByLabelText("What did you expect?"), "210.4");
		page.getByLabelText("What did you expect?").blur();
		await userEvent.click(page.getByText("416.2"));
		await expect(page.getByLabelText("What did you expect?")).toHaveFocus();
	},
};

/** A saved mark that the visitor only opened does not hold the page: the next click marks. */
export const ReadThenMarkAnother: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("221.0"));
		await userEvent.type(page.getByLabelText("What did you expect?"), "210.4");
		await userEvent.click(page.getByRole("button", { name: "Save" }));
		await userEvent.click(page.getByText("221.0"));
		await userEvent.click(page.getByText("416.2"));
		await expect(page.getByRole("dialog", { name: "Mark 2" })).toBeVisible();
	},
};

/** Escape closes the composer of a new mark, and the mark does not join the draft. */
export const CancelWithEscape: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("416.2"));
		await userEvent.keyboard("{Escape}");
		await expect(page.queryByRole("dialog", { name: "Mark 1" })).toBeNull();
	},
};

/** A click on a link marks the link and does not follow it. */
export const LinkStaysPut: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const { hash } = canvasElement.ownerDocument.location;
		await userEvent.click(page.getByRole("link", { name: "Balance sheet" }));
		await expect(canvasElement.ownerDocument.location.hash).toBe(hash);
	},
};

/** "Back to report" leaves the mode. */
export const BackToReport: Story = {
	play: async ({ args, canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: "Back to report" }));
		await expect(args.onDone).toHaveBeenCalled();
	},
};
