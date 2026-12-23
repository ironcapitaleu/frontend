import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { type DraftMark, markName } from "@/lib/feedback/marks";
import { MAX_MARKS } from "@/lib/feedback/report";
import { alwaysRecordingCamera } from "@/test/fixtures/feedback/mark-camera";

import { GAP } from "./composerPlace";
import { FeedbackMode, OUTLINE_INSET } from "./FeedbackMode";

/** A small statement table, so the stories have values to mark. */
function DemoPage({ isTall }: { isTall: boolean }) {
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
			{isTall ? (
				<p className="h-[300vh] max-w-xl text-sm">
					A long note that runs far past the bottom of the screen.
				</p>
			) : null}
		</section>
	);
}

/** The camera of the demo, which keeps the area of each screenshot. */
const recorded = alwaysRecordingCamera();

/** The props of the demo: the marks it starts with, and whether the page runs past the screen. */
interface FeedbackModeDemoProps {
	readonly onDone: () => void;
	readonly onExit: () => void;
	readonly onDiscard: () => void;
	readonly startMarks?: readonly DraftMark[];
	readonly isTall?: boolean;
}

/** Holds the marks, as the feedback panel does. */
function FeedbackModeDemo({
	onDone,
	onExit,
	onDiscard,
	startMarks = [],
	isTall = false,
}: FeedbackModeDemoProps) {
	const [marks, setMarks] = useState<readonly DraftMark[]>(startMarks);
	return (
		<>
			<DemoPage isTall={isTall} />
			<FeedbackMode
				marks={marks}
				onChange={setMarks}
				onDone={onDone}
				onExit={onExit}
				isReportStarted={marks.length > 0}
				onDiscard={onDiscard}
				onCapture={() => {}}
				camera={recorded.camera}
				theme="dark"
			/>
		</>
	);
}

/**
 * Feedback mode: the visitor clicks a value to mark it, or drags across an area with a mouse, and
 * writes a note about it. A click on the page marks and does nothing else. The bar at the bottom
 * counts the marks and opens the report. Pause, or Escape, hands the page back until the
 * visitor resumes marking with the button or M. Exit, or Escape once more, leaves the paused mode.
 * Discard asks first.
 */
const meta: Meta<typeof FeedbackModeDemo> = {
	title: "Feedback/FeedbackMode",
	component: FeedbackModeDemo,
	parameters: {
		layout: "fullscreen",
		docs: { story: { inline: false, iframeHeight: 480 } },
	},
	args: { onDone: fn(), onExit: fn(), onDiscard: fn() },
};

export default meta;
type Story = StoryObj<typeof meta>;

/** The mode as it starts: no marks yet, and the bar asks for a click. */
export const Default: Story = {};

/** Ten marks from another page, so the report is full. */
const FULL_REPORT: readonly DraftMark[] = Array.from(
	{ length: MAX_MARKS },
	(_, index) => ({
		id: `mark-${index}`,
		page: "/elsewhere",
		seen: "dark theme, 1280 × 800 window, 2026-12-21T22:45:00.000Z",
		value: `${index}`,
		selector: "td",
		label: "",
		name: "",
		kind: null,
		note: "",
		image: null,
		area: null,
	}),
);

/** A full report says so, and a click on a new value marks nothing. */
export const FullReportMarksNothing: Story = {
	args: { startMarks: FULL_REPORT },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("221.0"));
		await expect(page.queryByRole("dialog")).toBeNull();
	},
};

/** The bar's message on a full report. */
const FULL_MESSAGE = "Your summary is full. Choose Open summary to send it.";

/** A click on a full report shakes the bar's message, so the visitor sees why nothing opened. */
export const FullReportShakes: Story = {
	args: { startMarks: FULL_REPORT },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("221.0"));
		await expect(page.getByText(FULL_MESSAGE)).toHaveClass(
			"animate-shake-invalid",
		);
	},
};

/** A second click on a full report shakes the message again, as a new element. */
export const FullReportShakesAgain: Story = {
	args: { startMarks: FULL_REPORT },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("221.0"));
		const first = page.getByText(FULL_MESSAGE);
		await userEvent.click(page.getByText("210.4"));
		await expect(page.getByText(FULL_MESSAGE)).not.toBe(first);
	},
};

/** A drag across an area of a full report also shakes the message. */
export const FullReportRefusesADrag: Story = {
	args: { startMarks: FULL_REPORT },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const start = page.getByText("391.0");
		const { left, top } = start.getBoundingClientRect();
		const end = { x: left + 60, y: top + 60 };
		start.dispatchEvent(press("pointerdown", start));
		start.dispatchEvent(press("pointermove", start, end));
		start.dispatchEvent(press("pointerup", start, end));
		await nextRender();
		await expect(page.getByText(FULL_MESSAGE)).toHaveClass(
			"animate-shake-invalid",
		);
	},
};

/** A mark too tall for a composer above or below it gets the composer beside it, so the visitor sees what they write about. */
export const TallMarkStaysVisible: Story = {
	args: { isTall: true },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const note = page.getByText(/A long note/);
		await userEvent.click(note);
		const composer = await page.findByRole("dialog", { name: "Mark 1" });
		await expect(composer.getBoundingClientRect().left).toBeGreaterThanOrEqual(
			note.getBoundingClientRect().right,
		);
	},
};

/** A mark on an element taller than the screen opens its composer on the screen. */
export const TallMarkKeepsNoteOnScreen: Story = {
	args: { isTall: true },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const view = canvasElement.ownerDocument.defaultView;
		if (view === null) {
			throw new Error("The story has no window");
		}
		const note = page.getByText(/A long note/);
		view.scrollTo(0, note.getBoundingClientRect().top + view.innerHeight);
		const { left, top } = note.getBoundingClientRect();
		await userEvent.pointer({
			keys: "[MouseLeft]",
			target: note,
			coords: { clientX: left + 20, clientY: Math.max(top, 0) + 200 },
		});
		const composer = (
			await page.findByRole("dialog", { name: "Mark 1" })
		).getBoundingClientRect();

		const expectedResult = { onScreen: true };

		const result = {
			onScreen: composer.top >= 0 && composer.bottom <= view.innerHeight,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The visitor names a mark and picks its kind. The next click on the value shows both again. */
export const NameAndKindOfAMark: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("221.0"));
		await userEvent.click(page.getByRole("button", { name: "Bug" }));
		await userEvent.keyboard("Too high");
		const name = page.getByRole("textbox", { name: "Name of the mark" });
		await userEvent.clear(name);
		await userEvent.type(name, "Costs{Enter}");
		await userEvent.keyboard("{Control>}{Enter}{/Control}");
		await userEvent.click(page.getByText("221.0"));

		const expectedResult = {
			name: "Costs",
			note: "Too high",
			bug: "true",
			hint: "What does not work?",
		};

		const result = {
			name: page.getByRole<HTMLInputElement>("textbox", {
				name: "Name of the mark",
			}).value,
			note: page.getByLabelText<HTMLTextAreaElement>(
				"What's on your mind here?",
			).value,
			bug: page
				.getByRole("button", { name: "Bug" })
				.getAttribute("aria-pressed"),
			hint: page.getByLabelText<HTMLTextAreaElement>(
				"What's on your mind here?",
			).placeholder,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** A picked kind counts as a change, so a click on another value does not lose it. */
export const PickedKindKeepsTheNoteOpen: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("221.0"));
		await userEvent.click(page.getByRole("button", { name: "Improvement" }));
		await userEvent.click(page.getByText("416.2"));
		await expect(
			page.getByRole("button", { name: "Improvement" }),
		).toHaveAttribute("aria-pressed", "true");
	},
};

/** A long note grows the field, and the composer does not change sides of the mark while the visitor types. */
export const LongNoteKeepsComposerInPlace: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const bar = canvasElement.ownerDocument.querySelector("rect");
		if (bar === null) {
			throw new Error("The demo page has no bar");
		}
		// The composer is measured at its tallest first. A spacer then moves the bar down until
		// the composer fits under it, but not at its tallest. So it has to open above the bar at once.
		await userEvent.click(bar);
		const probe = await page.findByRole("dialog", { name: "Mark 1" });
		const probeField = page.getByLabelText("What's on your mind here?");
		const tallest =
			probe.offsetHeight +
			Number.parseFloat(getComputedStyle(probeField).maxHeight) -
			probeField.offsetHeight;
		await userEvent.keyboard("{Escape}");
		const controls = page
			.getByRole("region", { name: "Feedback mode" })
			.getBoundingClientRect();
		const { bottom: barBottom } = bar.getBoundingClientRect();
		const spacer = canvasElement.ownerDocument.createElement("div");
		spacer.style.height = `${controls.top - 2 * GAP - tallest - barBottom + 20}px`;
		canvasElement.prepend(spacer);
		await userEvent.click(bar);
		const composer = await page.findByRole("dialog", { name: "Mark 1" });
		const { bottom } = composer.getBoundingClientRect();
		const field = page.getByLabelText("What's on your mind here?");
		await userEvent.click(field);
		await userEvent.paste("A long note. ".repeat(38));
		await nextRender();
		const after = composer.getBoundingClientRect();

		const expectedResult = { sameBottom: true };

		const result = { sameBottom: Math.abs(after.bottom - bottom) < 1 };

		await expect(result).toEqual(expectedResult);
	},
};

/** A click on a cell opens the composer, and Save adds the mark to the bar's count. */
export const MarkAValue: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("221.0"));
		await userEvent.type(
			page.getByLabelText("What's on your mind here?"),
			"210.4",
		);
		await userEvent.click(page.getByRole("button", { name: "Save" }));
		await expect(page.getByText("1 mark")).toBeVisible();
	},
};

/** A mark outlines only on its own page. On another page, the bar still counts it. */
export const MarkStaysOnItsPage: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const { history, location } =
			canvasElement.ownerDocument.defaultView ?? window;
		const home = location.href;
		await userEvent.click(page.getByText("221.0"));
		await userEvent.type(
			page.getByLabelText("What's on your mind here?"),
			"210.4",
		);
		await userEvent.click(page.getByRole("button", { name: "Save" }));
		await expect(page.getByText("1", { exact: true })).toBeVisible();
		try {
			history.pushState(
				null,
				"",
				`${location.pathname}-elsewhere${location.search}`,
			);
			window.dispatchEvent(new Event("resize"));
			await waitFor(() =>
				expect(page.queryByText("1", { exact: true })).toBeNull(),
			);
			await expect(page.getByText("1 mark")).toBeVisible();
		} finally {
			history.replaceState(null, "", home);
		}
	},
};

/** A press with a mouse marks at its release, so a chart that draws its bar again at the press still gets the mark. */
export const MarkARedrawnBar: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const bar = canvasElement.ownerDocument.querySelector("rect");
		if (bar === null) {
			throw new Error("The demo page has no bar");
		}
		const drawn = bar.cloneNode() as Element;
		bar.dispatchEvent(press("pointerdown", bar));
		bar.replaceWith(drawn);
		drawn.dispatchEvent(press("pointerup", drawn));
		const composer = await page.findByRole("dialog", { name: "Mark 1" });
		// The composer opens under the bar that is in the page, not at the corner of the window.
		await expect(composer.getBoundingClientRect().top).toBeGreaterThan(
			drawn.getBoundingClientRect().bottom,
		);
	},
};

/** A right click marks nothing and opens no menu. */
export const RightClickMarksNothing: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const cell = page.getByText("221.0");
		cell.dispatchEvent(press("pointerdown", cell, { button: 2 }));
		cell.dispatchEvent(press("pointerup", cell, { button: 2 }));
		const menu = new MouseEvent("contextmenu", {
			bubbles: true,
			cancelable: true,
		});
		cell.dispatchEvent(menu);
		await expect(menu.defaultPrevented).toBe(true);
		await nextRender();
		await expect(page.queryByRole("dialog")).toBeNull();
	},
};

/** A pointer that moves less than 8 px marks the value under it, not an area. */
export const SmallMoveMarksValue: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const cell = page.getByText("221.0");
		const { left, top } = cell.getBoundingClientRect();
		cell.dispatchEvent(press("pointerdown", cell));
		cell.dispatchEvent(press("pointermove", cell, { x: left + 5, y: top + 4 }));
		cell.dispatchEvent(press("pointerup", cell, { x: left + 5, y: top + 4 }));
		await expect(
			await page.findByRole("textbox", { name: "Name of the mark" }),
		).toHaveValue("Cost of revenue, FY2025 · 221.0");
	},
};

/** The outline and the note stay where they are on the page, so both scroll away with the value. */
export const MarkAndNoteStayOnThePage: Story = {
	args: { isTall: true },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const body = canvasElement.ownerDocument.body;
		await userEvent.click(page.getByText("416.2"));
		const tops = () =>
			[
				page.getByRole("dialog", { name: "Mark 1" }),
				body.querySelector(".outline-solid"),
			].map((box) => Math.round(box?.getBoundingClientRect().top ?? 0));
		const before = tops();
		const view = canvasElement.ownerDocument.defaultView ?? window;
		view.scrollBy({ top: 120, behavior: "instant" });
		// The read comes before the next frame, so a box that is moved after the scroll fails.
		await expect(tops()).toEqual(before.map((top) => top - 120));
	},
};

/** A mark in a table that scrolls on its own never makes the page wider than the screen. */
export const ScrolledTableKeepsThePageWidth: Story = {
	play: async ({ canvasElement }) => {
		const body = canvasElement.ownerDocument.body;
		const box = canvasElement.ownerDocument.createElement("div");
		box.style.cssText = "width: 200px; overflow-x: auto";
		const wide = canvasElement.ownerDocument.createElement("div");
		wide.style.cssText = `width: ${window.innerWidth * 2}px; text-align: right`;
		wide.innerHTML = "<span>Newest value</span>";
		box.append(wide);
		canvasElement.prepend(box);
		box.scrollLeft = box.scrollWidth;
		await userEvent.click(within(body).getByText("Newest value"));
		box.scrollLeft = 0;
		await nextRender();
		await expect(
			canvasElement.ownerDocument.documentElement.scrollWidth,
		).toBeLessThanOrEqual(window.innerWidth);
	},
};

/** Escape with a typed note off the screen shows the note again and keeps its text. */
export const EscapeShowsANoteOffTheScreen: Story = {
	args: { isTall: true },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("416.2"));
		await userEvent.keyboard("Too low");
		window.scrollTo({
			top: document.documentElement.scrollHeight,
			behavior: "instant",
		});
		await userEvent.keyboard("{Escape}");
		const field = page.getByLabelText<HTMLTextAreaElement>(
			"What's on your mind here?",
		);
		const { top, bottom } = field.getBoundingClientRect();
		await expect({
			text: field.value,
			isOnScreen: top >= 0 && bottom <= window.innerHeight,
		}).toEqual({ text: "Too low", isOnScreen: true });
	},
};

/** "Open summary" with a typed note leads back to the note, so its text is not lost. */
export const OpenReportKeepsATypedNote: Story = {
	args: { isTall: true, onDone: fn() },
	play: async ({ canvasElement, args }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("416.2"));
		await userEvent.keyboard("Too low");
		window.scrollTo({
			top: document.documentElement.scrollHeight,
			behavior: "instant",
		});
		await userEvent.click(page.getByRole("button", { name: "Open summary" }));
		await expect(args.onDone).not.toHaveBeenCalled();
	},
};

/** While a note is open, the bar says what the visitor does first. */
export const OpenNoteNamesTheNextStep: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("416.2"));
		await expect(
			page.getByText("Save or cancel the note first."),
		).toBeVisible();
	},
};

/** The note of a saved mark has no Cancel, so the bar names Remove. */
export const OpenSavedNoteNamesTheNextStep: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("416.2"));
		await userEvent.keyboard("Too low{Control>}{Enter}{/Control}");
		await userEvent.click(page.getByText("416.2"));
		await expect(
			page.getByText("Save the note or remove the mark first."),
		).toBeVisible();
	},
};

/** A refused "Open summary" shakes the text of the bar. */
export const RefusedOpenReportShakes: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("416.2"));
		await userEvent.keyboard("Too low");
		await userEvent.click(page.getByRole("button", { name: "Open summary" }));
		await expect(page.getByText("Save or cancel the note first.")).toHaveClass(
			"animate-shake-invalid",
		);
	},
};

/** A drag past the bottom of the window ends at its edge, so the page does not grow. */
export const DragStopsAtTheWindowEdge: Story = {
	play: async ({ canvasElement }) => {
		const { body } = canvasElement.ownerDocument;
		const { left, top } = within(body)
			.getByText("391.0")
			.getBoundingClientRect();
		body.dispatchEvent(press("pointerdown", body, { x: left, y: top }));
		body.dispatchEvent(
			press("pointermove", body, {
				x: left + 40,
				y: window.innerHeight + 500,
			}),
		);
		await nextRender();
		const box = body.querySelector(".outline-dashed")?.getBoundingClientRect();
		body.dispatchEvent(press("pointercancel", body));
		await expect(box?.bottom).toBeLessThanOrEqual(window.innerHeight);
	},
};

/** A finger drag scrolls the page and marks no area. A tap marks the value at the click. */
export const TouchMarksAtClick: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const cell = page.getByText("221.0");
		const { left, top } = cell.getBoundingClientRect();
		const touch = { pointerType: "touch" };
		cell.dispatchEvent(press("pointerdown", cell, touch));
		cell.dispatchEvent(
			press("pointermove", cell, { ...touch, x: left - 50, y: top - 50 }),
		);
		cell.dispatchEvent(press("pointerup", cell, touch));
		await nextRender();
		await expect(page.queryByRole("dialog")).toBeNull();
		cell.dispatchEvent(press("pointerdown", cell, touch));
		cell.dispatchEvent(press("pointerup", cell, touch));
		await nextRender();
		await expect(page.queryByRole("dialog")).toBeNull();
		cell.dispatchEvent(
			new MouseEvent("click", { bubbles: true, cancelable: true }),
		);
		await expect(
			await page.findByRole("textbox", { name: "Name of the mark" }),
		).toHaveValue("Cost of revenue, FY2025 · 221.0");
	},
};

/**
 * A drag across cells marks the area, and the mark lists the values inside it. The outline keeps
 * the area the visitor dragged, while dragging and once saved.
 */
export const DragAcrossAnArea: Story = {
	play: async ({ canvasElement }) => {
		recorded.clear();
		const page = within(canvasElement.ownerDocument.body);
		const first = page.getByText("391.0").getBoundingClientRect();
		const last = page.getByText("221.0").getBoundingClientRect();
		const body = canvasElement.ownerDocument.body;
		const from = { x: first.left - 20, y: first.top - 4 };
		const to = { x: last.right + 4, y: last.bottom + 4 };
		body.dispatchEvent(press("pointerdown", body, from));
		body.dispatchEvent(press("pointermove", body, to));
		await nextRender();
		await expect(outlineLeft(body, "outline-dashed") - from.x).toBeCloseTo(
			OUTLINE_INSET,
			0,
		);
		body.dispatchEvent(press("pointerup", body, to));
		await expect(
			await page.findByRole("textbox", { name: "Name of the mark" }),
		).toHaveValue("2.1 Income Statement · 391.0, 416.2, 210.4, 221.0");
		await expect(outlineLeft(body, "outline-solid") - from.x).toBeCloseTo(
			OUTLINE_INSET,
			0,
		);
		await expect(recorded.areas.at(-1)?.left).toBeCloseTo(from.x, 0);
	},
};

/** The dashed box follows the pointer when a drag goes past a value, and does not stop at its edge. */
export const DragBoxFollowsThePointer: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const body = canvasElement.ownerDocument.body;
		const value = page.getByText("391.0").getBoundingClientRect();
		const to = { x: value.right + 10, y: value.bottom + 60 };
		body.dispatchEvent(
			press("pointerdown", body, { x: value.left - 20, y: value.top - 4 }),
		);
		body.dispatchEvent(press("pointermove", body, to));
		await nextRender();
		const box = body.querySelector(".outline-dashed")?.getBoundingClientRect();
		await expect((box?.bottom ?? 0) - to.y).toBeCloseTo(-OUTLINE_INSET, 0);
		body.dispatchEvent(press("pointercancel", body));
	},
};

/** A value under a drag sees no pointer move, so a chart draws no hover band or tooltip over the box. */
export const DragKeepsMovesFromThePage: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const start = page.getByText("391.0");
		const other = page.getByText("221.0");
		const seen: string[] = [];
		for (const type of [
			"pointermove",
			"mousemove",
			"pointerover",
			"mouseover",
		]) {
			other.addEventListener(type, () => seen.push(type));
		}
		const { left, top } = other.getBoundingClientRect();
		const over = { x: left + 2, y: top + 2 };
		const at = { bubbles: true, clientX: over.x, clientY: over.y };
		start.dispatchEvent(press("pointerdown", start));
		// A move well past the drag size makes the press an area drag, wherever the cells sit.
		const from = start.getBoundingClientRect();
		start.dispatchEvent(
			press("pointermove", start, { x: from.left + 40, y: from.top + 40 }),
		);
		other.dispatchEvent(press("pointermove", other, over));
		other.dispatchEvent(press("pointerover", other, over));
		other.dispatchEvent(new MouseEvent("mousemove", at));
		other.dispatchEvent(new MouseEvent("mouseover", at));
		await expect(seen).toEqual([]);
		start.dispatchEvent(press("pointercancel", start));
	},
};

/** After the release, the page sees pointer moves again. */
export const MovesReachThePageAfterADrag: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const start = page.getByText("391.0");
		const other = page.getByText("221.0");
		const seen: string[] = [];
		other.addEventListener("mousemove", () => seen.push("mousemove"));
		start.dispatchEvent(press("pointerdown", start));
		other.dispatchEvent(press("pointerup", other));
		other.dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
		await expect(seen).toEqual(["mousemove"]);
	},
};

/** A drag that ends away from where it began tells the page the pointer left, so no hover sticks. */
export const DragEndLeavesTheStart: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const start = page.getByText("391.0");
		const other = page.getByText("221.0");
		const seen: string[] = [];
		start.addEventListener("mouseout", () => seen.push("mouseout"));
		start.dispatchEvent(press("pointerover", start));
		start.dispatchEvent(press("pointerdown", start));
		const { left, top } = other.getBoundingClientRect();
		const end = { x: left + 2, y: top + 2 };
		other.dispatchEvent(press("pointermove", other, end));
		other.dispatchEvent(press("pointerup", other, end));
		await expect(seen).toEqual(["mouseout"]);
	},
};

/** A press that moves less than a drag lets the page see the pointer leave the value. */
export const ShortPressLeavesTheStart: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const start = page.getByText("391.0");
		const seen: string[] = [];
		start.addEventListener("mouseout", () => seen.push("mouseout"));
		start.dispatchEvent(press("pointerdown", start));
		const { left, top } = start.getBoundingClientRect();
		const near = { x: left - 2, y: top + 1 };
		start.dispatchEvent(press("pointermove", start, near));
		start.dispatchEvent(
			new MouseEvent("mouseout", {
				bubbles: true,
				clientX: near.x,
				clientY: near.y,
			}),
		);
		start.dispatchEvent(press("pointercancel", start, near));
		await expect(seen).toEqual(["mouseout"]);
	},
};

/** An area drag that ends outside the window still tells the pressed value the pointer left. */
export const DragOutOfTheWindowLeavesTheStart: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const start = page.getByText("391.0");
		const seen: string[] = [];
		start.addEventListener("mouseout", () => seen.push("mouseout"));
		start.dispatchEvent(press("pointerover", start));
		start.dispatchEvent(press("pointerdown", start));
		const outside = { x: -10, y: -10 };
		start.dispatchEvent(press("pointermove", start, outside));
		start.dispatchEvent(press("pointerup", start, outside));
		await expect(seen).toEqual(["mouseout"]);
	},
};

/** An area drag that Escape ended still tells the page the pointer left the element it started on. */
export const EscapedDragShowsThePointerLeft: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const start = page.getByText("391.0");
		let pointerLeft = false;
		start.addEventListener("pointerout", () => {
			pointerLeft = true;
		});
		start.dispatchEvent(press("pointerover", start));
		await escapeADrag(start);
		await expect(pointerLeft).toBe(true);
	},
};

/** Drags 60 px from an element, presses Escape, then releases with the click that follows. */
async function escapeADrag(start: Element): Promise<void> {
	const { left, top } = start.getBoundingClientRect();
	const end = { x: left + 60, y: top + 60 };
	start.dispatchEvent(press("pointerdown", start));
	start.dispatchEvent(press("pointermove", start, end));
	await userEvent.keyboard("{Escape}");
	start.dispatchEvent(press("pointerup", start, end));
	start.dispatchEvent(
		new MouseEvent("click", { bubbles: true, clientX: end.x, clientY: end.y }),
	);
	await nextRender();
}

/** The left edge of the last outline with the given line style. */
function outlineLeft(body: HTMLElement, style: string): number {
	const outlines = body.querySelectorAll(`.${style}`);
	return outlines[outlines.length - 1]?.getBoundingClientRect().left ?? -1;
}

/** Waits for React to draw what the last events changed, so a check for nothing is not too early. */
function nextRender(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 100));
}

/**
 * A pointer event at a place on the screen: by default the primary button of a mouse, just
 * inside the top left corner of the target.
 */
function press(
	type: string,
	target: Element,
	{
		x = target.getBoundingClientRect().left + 1,
		y = target.getBoundingClientRect().top + 1,
		button = 0,
		pointerType = "mouse",
	}: { x?: number; y?: number; button?: number; pointerType?: string } = {},
): PointerEvent {
	return new PointerEvent(type, {
		bubbles: true,
		cancelable: true,
		pointerType,
		button,
		clientX: x,
		clientY: y,
	});
}

/** A move across the page draws no outline, so browsing in feedback mode stays quiet. */
export const MoveDrawsNoOutline: Story = {
	play: async ({ canvasElement }) => {
		const body = canvasElement.ownerDocument.body;
		const cell = within(body).getByText("221.0");
		cell.dispatchEvent(new PointerEvent("pointermove", hoverAt(cell)));
		await nextRender();
		await expect(body.querySelector(".outline-dashed")).toBeNull();
	},
};

/** Holding ⌘ or Ctrl shows the outline of what a click marks. */
export const HeldKeyShowsWhatAClickMarks: Story = {
	play: async ({ canvasElement }) => {
		const body = canvasElement.ownerDocument.body;
		const cell = within(body).getByText("221.0");
		cell.dispatchEvent(
			new PointerEvent("pointermove", { ...hoverAt(cell), metaKey: true }),
		);
		await waitFor(() =>
			expect(body.querySelector(".outline-dashed")).not.toBeNull(),
		);
	},
};

/** Pressing ⌘ or Ctrl shows the outline at once, with no move of the pointer. */
export const PressedKeyShowsTheOutline: Story = {
	play: async ({ canvasElement }) => {
		const body = canvasElement.ownerDocument.body;
		const cell = within(body).getByText("221.0");
		cell.dispatchEvent(new PointerEvent("pointermove", hoverAt(cell)));
		window.dispatchEvent(
			new KeyboardEvent("keydown", { key: "Meta", metaKey: true }),
		);
		await waitFor(() =>
			expect(body.querySelector(".outline-dashed")).not.toBeNull(),
		);
	},
};

/** Leaving the window hides the outline, because the browser sends no keyup there. */
export const LeftWindowHidesTheOutline: Story = {
	play: async ({ canvasElement }) => {
		const body = canvasElement.ownerDocument.body;
		const cell = within(body).getByText("221.0");
		cell.dispatchEvent(
			new PointerEvent("pointermove", { ...hoverAt(cell), metaKey: true }),
		);
		await waitFor(() =>
			expect(body.querySelector(".outline-dashed")).not.toBeNull(),
		);
		window.dispatchEvent(new Event("blur"));
		await waitFor(() =>
			expect(body.querySelector(".outline-dashed")).toBeNull(),
		);
	},
};

/** ⌘ held for a shortcut in the note, such as ⌘Enter, shows no outline. */
export const ShortcutInNoteShowsNoOutline: Story = {
	play: async ({ canvasElement }) => {
		const body = canvasElement.ownerDocument.body;
		const page = within(body);
		const cell = page.getByText("221.0");
		await userEvent.click(cell);
		cell.dispatchEvent(
			new PointerEvent("pointermove", hoverAt(page.getByText("416.2"))),
		);
		page.getByLabelText("What's on your mind here?").dispatchEvent(
			new KeyboardEvent("keydown", {
				key: "Meta",
				metaKey: true,
				bubbles: true,
			}),
		);
		await nextRender();
		await expect(body.querySelector(".outline-dashed")).toBeNull();
	},
};

/** Releasing the key hides the outline, with no move of the pointer. */
export const ReleasedKeyHidesTheOutline: Story = {
	play: async ({ canvasElement }) => {
		const body = canvasElement.ownerDocument.body;
		const cell = within(body).getByText("221.0");
		cell.dispatchEvent(
			new PointerEvent("pointermove", { ...hoverAt(cell), ctrlKey: true }),
		);
		await waitFor(() =>
			expect(body.querySelector(".outline-dashed")).not.toBeNull(),
		);
		window.dispatchEvent(
			new KeyboardEvent("keyup", { key: "Control", ctrlKey: false }),
		);
		await waitFor(() =>
			expect(body.querySelector(".outline-dashed")).toBeNull(),
		);
	},
};

/** On a tablet the bar holds its hint on one or two lines, not in a narrow column. */
export const BarFitsItsHintOnATablet: Story = {
	globals: { viewport: { value: "tablet", isRotated: false } },
	play: async ({ canvasElement }) => {
		const view = canvasElement.ownerDocument.defaultView ?? window;
		const bar = within(canvasElement.ownerDocument.body).getByRole("region", {
			name: "Feedback mode",
		});
		await expect(bar.getBoundingClientRect().width).toBeGreaterThan(
			view.innerWidth / 2,
		);
	},
};

/** A pointer move over the middle of an element. */
function hoverAt(target: Element): PointerEventInit {
	const box = target.getBoundingClientRect();
	return {
		bubbles: true,
		pointerType: "mouse",
		clientX: box.left + box.width / 2,
		clientY: box.top + box.height / 2,
	};
}

/** A click on a second value keeps the note the visitor typed for the first. */
export const KeepTypedNote: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("221.0"));
		await userEvent.type(
			page.getByLabelText("What's on your mind here?"),
			"210.4",
		);
		await userEvent.click(page.getByText("416.2"));
		await expect(page.getByLabelText("What's on your mind here?")).toHaveValue(
			"210.4",
		);
	},
};

/** A click held back by a typed note moves the focus to the note, so the visitor sees what waits. */
export const FocusTypedNote: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("221.0"));
		await userEvent.type(
			page.getByLabelText("What's on your mind here?"),
			"210.4",
		);
		page.getByLabelText("What's on your mind here?").blur();
		await userEvent.click(page.getByText("416.2"));
		await expect(
			page.getByLabelText("What's on your mind here?"),
		).toHaveFocus();
	},
};

/** A saved mark that the visitor only opened does not hold the page: the next click marks. */
export const ReadThenMarkAnother: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("221.0"));
		await userEvent.type(
			page.getByLabelText("What's on your mind here?"),
			"210.4",
		);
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

/** Escape with a note open closes the note, and the mode keeps marking. */
export const EscapeClosesNoteFirst: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("416.2"));
		await userEvent.keyboard("{Escape}");
		await expect(page.queryByRole("button", { name: /^Resume/ })).toBeNull();
	},
};

/** A second Escape pauses the mode and does not leave it. */
export const PauseWithEscape: Story = {
	play: async ({ args, canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("416.2"));
		await userEvent.keyboard("{Escape}{Escape}");
		await expect(args.onDone).not.toHaveBeenCalled();
	},
};

/** Pause waits while a note is open, so a typed note is not lost behind the paused page. */
export const PauseWaitsForNote: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("416.2"));
		await expect(page.getByRole("button", { name: /Pause/ })).toBeDisabled();
	},
};

/** A paused page shows its usual pointer, not the crosshair of the mode. */
export const PausedPageKeepsItsCursor: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: /Pause/ }));
		await expect(
			canvasElement.ownerDocument.documentElement.dataset.feedbackMode,
		).toBeUndefined();
	},
};

/** Escape during a drag ends the drag and keeps the mode marking. */
export const EscapeEndsADrag: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await escapeADrag(page.getByText("391.0"));
		await expect(page.queryByRole("button", { name: /^Resume/ })).toBeNull();
	},
};

/** A drag that Escape ended marks nothing, not even with the click after the release. */
export const EscapedDragMarksNothing: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await escapeADrag(page.getByText("391.0"));
		await expect(page.queryByRole("dialog", { name: "Mark 1" })).toBeNull();
	},
};

/** On a wide screen the three kinds share one line of the composer. */
export const KindsShareALine: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("221.0"));
		const topOf = (name: string) =>
			page.getByRole("button", { name }).getBoundingClientRect().top;
		await expect(topOf("Improvement")).toBe(topOf("Wrong data"));
	},
};

/** On a phone the composer docks above the bar. Its name and kinds fit inside it, and each kind is at least 44 px tall. */
export const ComposerOnAPhone: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("221.0"));
		const composer = await page.findByRole("dialog", { name: "Mark 1" });
		const { left, right } = composer.getBoundingClientRect();
		const improvement = page
			.getByRole("button", { name: "Improvement" })
			.getBoundingClientRect();
		const kinds = within(
			page.getByRole("group", { name: "Kind of feedback" }),
		).getAllByRole("button");

		const expectedResult = {
			fits: true,
			onScreen: true,
			improvementInside: true,
			tapTargets: true,
		};

		const result = {
			fits: composer.scrollWidth <= composer.clientWidth,
			onScreen:
				left >= 0 &&
				right <= canvasElement.ownerDocument.documentElement.clientWidth,
			improvementInside: improvement.right <= right,
			tapTargets: kinds.every(
				(button) => button.getBoundingClientRect().height >= 44,
			),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Escape leaves a paused mode, so a visitor without marks gets out. */
export const EscapeWhilePausedExits: Story = {
	play: async ({ args }) => {
		await userEvent.keyboard("{Escape}{Escape}");
		await expect(args.onExit).toHaveBeenCalledOnce();
	},
};

/** An Escape that is held pauses the mode and does not leave it. */
export const HeldEscapeOnlyPauses: Story = {
	play: async ({ args, canvasElement }) => {
		await userEvent.keyboard("{Escape}");
		canvasElement.ownerDocument.body.dispatchEvent(
			new KeyboardEvent("keydown", {
				key: "Escape",
				repeat: true,
				bubbles: true,
				cancelable: true,
			}),
		);
		await expect(args.onExit).not.toHaveBeenCalled();
	},
};

/** Escape on the discard question of a paused mode keeps the feedback and does not leave the mode. */
export const EscapeOnThePausedQuestionStays: Story = {
	args: { startMarks: FULL_REPORT.slice(0, 1) },
	play: async ({ args }) => {
		await userEvent.keyboard("{Escape}x{Escape}");
		await expect(args.onExit).not.toHaveBeenCalled();
	},
};

/** An Escape that the page uses, such as to clear a pinned bar of a chart, stays with the page. */
export const EscapeOfThePageStays: Story = {
	play: async ({ args, canvasElement }) => {
		const { body } = canvasElement.ownerDocument;
		await userEvent.keyboard("{Escape}");
		const claim = (event: KeyboardEvent) => event.preventDefault();
		body.addEventListener("keydown", claim);
		await userEvent.keyboard("{Escape}");
		body.removeEventListener("keydown", claim);
		await expect(args.onExit).not.toHaveBeenCalled();
	},
};

/** With marks the paused bar holds the most buttons: Discard, Exit, Resume marking, Open summary. */
export const PausedWithMarks: Story = {
	args: { startMarks: FULL_REPORT.slice(0, 1) },
	play: async ({ args, canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: "Pause" }));
		await userEvent.click(page.getByRole("button", { name: "Exit" }));
		await expect(args.onExit).toHaveBeenCalledOnce();
	},
};

/** With a full summary the paused bar is one line on a tablet. */
export const PausedBarIsOneLine: Story = {
	args: { startMarks: FULL_REPORT },
	globals: { viewport: { value: "tablet", isRotated: false } },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: "Pause" }));
		const bar = page.getByRole("region", { name: "Feedback mode" });
		const open = page.getByRole("button", { name: "Open summary" });
		await expect(bar.clientHeight).toBeLessThan(open.offsetHeight * 2);
	},
};

/** On a phone with a full summary, the four buttons of the paused bar share one line below its text. */
export const PausedButtonsShareALineOnAPhone: Story = {
	args: { startMarks: FULL_REPORT },
	globals: { viewport: { value: "mobile2", isRotated: false } },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: "Pause" }));
		const topOf = (element: HTMLElement) => element.offsetTop;
		const button = (name: string) => page.getByRole("button", { name });

		const expectedResult = { oneLine: true, belowTheText: true };

		const result = {
			oneLine: topOf(button("Open summary")) === topOf(button("Discard")),
			belowTheText: topOf(button("Discard")) > topOf(page.getByText("Paused")),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** On a small phone the paused bar without marks is one line inside the screen. */
export const PausedOnAPhone: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: /Pause/ }));
		const exit = page.getByRole("button", { name: "Exit" });
		const open = page.getByRole("button", { name: "Open summary" });
		const width = canvasElement.ownerDocument.documentElement.clientWidth;

		const expectedResult = { oneLine: true, insideScreen: true };

		const result = {
			oneLine: open.offsetTop === exit.offsetTop,
			insideScreen: Math.round(open.getBoundingClientRect().right) <= width,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** A paused mode lets a link work, so the visitor can open another tab of the page. */
export const PausedLinkWorks: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		const link = page.getByRole("link", { name: "Balance sheet" });
		const seen: boolean[] = [];
		link.addEventListener("click", (event) => {
			seen.push(event.defaultPrevented);
			// The story stays on its page. The click reached the link unblocked.
			event.preventDefault();
		});
		await userEvent.click(page.getByRole("button", { name: "Pause" }));
		await userEvent.click(link);
		await expect(seen).toEqual([false]);
	},
};

/** "Resume marking" makes a click mark a value again. */
export const ResumeMarking: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: "Pause" }));
		await userEvent.click(page.getByRole("button", { name: /^Resume/ }));
		await userEvent.click(page.getByText("416.2"));
		await expect(page.getByRole("dialog", { name: "Mark 1" })).toBeVisible();
	},
};

/** M resumes marking, the reverse of Escape. */
export const ResumeWithM: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: "Pause" }));
		await userEvent.keyboard("m");
		await expect(page.getByRole("button", { name: /Pause/ })).toBeVisible();
	},
};

/** ⌘M is a key of the browser, so it does not resume marking. */
export const ModifiedMKeepsThePause: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: "Pause" }));
		await userEvent.keyboard("{Meta>}m{/Meta}");
		await expect(page.getByRole("button", { name: /^Resume/ })).toBeVisible();
	},
};

/** An empty report has nothing to discard, so the bar shows no Discard. */
export const NoDiscardForAnEmptyReport: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await expect(page.queryByRole("button", { name: "Discard" })).toBeNull();
	},
};

/** Discard asks first and discards nothing until the visitor confirms. */
export const DiscardAsksFirst: Story = {
	args: { startMarks: FULL_REPORT.slice(0, 1) },
	play: async ({ args, canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: "Discard" }));
		await expect(page.getByRole("alert")).toHaveTextContent(
			"Discard your feedback?",
		);
		await expect(args.onDiscard).not.toHaveBeenCalled();
	},
};

/** A confirmed discard hands the report to the panel to clear. */
export const DiscardConfirmed: Story = {
	args: { startMarks: FULL_REPORT.slice(0, 1) },
	play: async ({ args, canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: "Discard" }));
		await userEvent.click(page.getByRole("button", { name: "Discard" }));
		await expect(args.onDiscard).toHaveBeenCalledOnce();
	},
};

/** Enter on "Keep feedback" keeps the report. */
export const EnterKeepsTheReport: Story = {
	args: { startMarks: FULL_REPORT.slice(0, 1) },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: "Discard" }));
		await userEvent.keyboard("{ArrowLeft}{Enter}");
		await expect(
			page.getByRole("button", { name: "Open summary" }),
		).toBeVisible();
	},
};

/** A kept report gives the focus back to Discard, so a keyboard visitor stays in the bar. */
export const KeptReportFocusesDiscard: Story = {
	args: { startMarks: FULL_REPORT.slice(0, 1) },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: "Discard" }));
		await userEvent.click(page.getByRole("button", { name: "Keep feedback" }));
		await expect(page.getByRole("button", { name: "Discard" })).toHaveFocus();
	},
};

/** M while Discard asks keeps the pause, so the mode stays paused once the visitor keeps the report. */
export const MWhileAskingKeepsThePause: Story = {
	args: { startMarks: FULL_REPORT.slice(0, 1) },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: "Pause" }));
		await userEvent.click(page.getByRole("button", { name: "Discard" }));
		await userEvent.keyboard("m");
		await userEvent.click(page.getByRole("button", { name: "Keep feedback" }));
		await expect(page.getByRole("button", { name: /^Resume/ })).toBeVisible();
	},
};

/** X asks before it discards, as the Discard button does. */
export const XAsksToDiscard: Story = {
	args: { startMarks: FULL_REPORT.slice(0, 1) },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.keyboard("x");
		await expect(
			page.getByRole("button", { name: "Keep feedback" }),
		).toBeVisible();
	},
};

/** Enter confirms the discard that X asks for. */
export const EnterConfirmsTheDiscard: Story = {
	args: { startMarks: FULL_REPORT.slice(0, 1) },
	play: async ({ args }) => {
		await userEvent.keyboard("x{Enter}");
		await expect(args.onDiscard).toHaveBeenCalledOnce();
	},
};

/** A second X does nothing, so a double press deletes no report. */
export const SecondXDiscardsNothing: Story = {
	args: { startMarks: FULL_REPORT.slice(0, 1) },
	play: async ({ args }) => {
		await userEvent.keyboard("xx");
		await expect(args.onDiscard).not.toHaveBeenCalled();
	},
};

/** An X in a note is a letter of the note. */
export const XInANoteIsText: Story = {
	args: { startMarks: FULL_REPORT.slice(0, 1) },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("416.2"));
		await userEvent.keyboard("x");
		await expect(page.getByLabelText("What's on your mind here?")).toHaveValue(
			"x",
		);
	},
};

/** Enter opens the report, also when no button holds the focus. */
export const EnterOpensTheReport: Story = {
	play: async ({ args, canvasElement }) => {
		const { activeElement } = canvasElement.ownerDocument;
		(activeElement as HTMLElement | null)?.blur();
		await userEvent.keyboard("{Enter}");
		await expect(args.onDone).toHaveBeenCalledOnce();
	},
};

/** A saved note gives the focus to "Open summary", so the next Enter opens the report. */
export const SavedNoteFocusesTheBar: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("416.2"));
		await userEvent.keyboard("Too low{Control>}{Enter}{/Control}");
		await expect(
			page.getByRole("button", { name: "Open summary" }),
		).toHaveFocus();
	},
};

/** A canceled note gives the focus to the bar too. */
export const CanceledNoteFocusesTheBar: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("416.2"));
		await userEvent.keyboard("{Escape}");
		await expect(
			page.getByRole("button", { name: "Open summary" }),
		).toHaveFocus();
	},
};

/** The Enter of ⌘Enter saves the note. Held a moment longer, it does not open the report. */
export const HeldSaveKeyStaysInTheMode: Story = {
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByText("416.2"));
		await userEvent.keyboard("Too low{Control>}{Enter}{/Control}");
		const repeated = new KeyboardEvent("keydown", {
			key: "Enter",
			repeat: true,
			bubbles: true,
			cancelable: true,
		});
		page.getByRole("button", { name: "Open summary" }).dispatchEvent(repeated);
		await expect(repeated.defaultPrevented).toBe(true);
	},
};

/** The arrow keys move between the buttons of the bar. */
export const ArrowsMoveInTheBar: Story = {
	args: { startMarks: FULL_REPORT.slice(0, 1) },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
		await expect(page.getByRole("button", { name: "Discard" })).toHaveFocus();
	},
};

/** The arrow keys also move between "Keep feedback" and "Discard", so Enter confirms the discard again. */
export const ArrowsMoveInTheQuestion: Story = {
	args: { startMarks: FULL_REPORT.slice(0, 1) },
	play: async ({ args }) => {
		await userEvent.keyboard("x{ArrowLeft}{ArrowRight}{Enter}");
		await expect(args.onDiscard).toHaveBeenCalledOnce();
	},
};

/** X asks to discard while the mode is paused too. */
export const XWhilePausedAsks: Story = {
	args: { startMarks: FULL_REPORT.slice(0, 1) },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: "Pause" }));
		await userEvent.keyboard("x");
		await expect(
			page.getByRole("button", { name: "Keep feedback" }),
		).toBeVisible();
	},
};

/** Enter opens the report while the mode is paused, also with the focus on the page. */
export const EnterWhilePausedOpensTheReport: Story = {
	play: async ({ args, canvasElement }) => {
		const { body } = canvasElement.ownerDocument;
		await userEvent.click(within(body).getByRole("button", { name: "Pause" }));
		(body.ownerDocument.activeElement as HTMLElement | null)?.blur();
		await userEvent.keyboard("{Enter}");
		await expect(args.onDone).toHaveBeenCalledOnce();
	},
};

/** A dialog that the visitor opens on the paused page keeps its keys. */
export const DialogOnThePausedPageKeepsItsKeys: Story = {
	args: { startMarks: FULL_REPORT.slice(0, 1) },
	play: async ({ canvasElement }) => {
		const { body } = canvasElement.ownerDocument;
		const page = within(body);
		await userEvent.click(page.getByRole("button", { name: "Pause" }));
		const dialog = body.ownerDocument.createElement("div");
		dialog.setAttribute("role", "dialog");
		body.append(dialog);
		await userEvent.keyboard("x");
		dialog.remove();
		await expect(
			page.queryByRole("button", { name: "Keep feedback" }),
		).toBeNull();
	},
};

/** Escape keeps the report and brings the bar back. */
export const EscapeKeepsTheReport: Story = {
	args: { startMarks: FULL_REPORT.slice(0, 1) },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: "Discard" }));
		await userEvent.keyboard("{Escape}");
		await expect(
			page.getByRole("button", { name: "Open summary" }),
		).toBeVisible();
	},
};

/** While Discard asks, a click on the page marks nothing. */
export const DiscardQuestionTakesNoMarks: Story = {
	args: { startMarks: FULL_REPORT.slice(0, 1) },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: "Discard" }));
		await userEvent.click(page.getByText("416.2"));
		await expect(page.queryByRole("dialog", { name: "Mark 2" })).toBeNull();
	},
};

/** "Open summary" leaves the mode. */
export const OpenReport: Story = {
	play: async ({ args, canvasElement }) => {
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(page.getByRole("button", { name: "Open summary" }));
		await expect(args.onDone).toHaveBeenCalled();
	},
};
