import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, fn, userEvent, within } from "storybook/test";

import { CompanyChip } from "./CompanyChip";

/** One company of Side by Side, in each state of DESIGN.md §9 "States". */
const meta: Meta<typeof CompanyChip> = {
	title: "SideBySide/CompanyChip",
	component: CompanyChip,
	tags: ["autodocs"],
	args: {
		ticker: "AAPL",
		name: "APPLE INC.",
		slot: 1,
		status: { kind: "drawn" },
		onRemove: fn(),
	},
};

export default meta;
type Story = StoryObj<typeof CompanyChip>;

/** A company that draws a line, in the color of slot 1. */
export const Drawn: Story = {};

/** A company that draws a line, in the dark theme. */
export const DrawnDark: Story = { globals: { theme: "dark" } };

/** A company whose file is still loading. */
export const Loading: Story = {
	args: {
		ticker: "MSFT",
		name: "MICROSOFT CORP",
		slot: 2,
		status: { kind: "loading" },
	},
};

/** A company whose file failed: it keeps its swatch and offers "Retry". */
export const Failed: Story = {
	args: {
		ticker: "META",
		name: "META PLATFORMS, INC.",
		slot: 4,
		status: { kind: "failed", onRetry: fn() },
	},
};

/** A company of the list with no file: it reads "Could not load" and offers no "Retry". */
export const NoFile: Story = {
	args: {
		ticker: "META",
		name: "META PLATFORMS, INC.",
		slot: 4,
		status: { kind: "failed" },
	},
	play: async ({ canvasElement }) => {
		const expectedResult = null;

		const result = within(canvasElement).queryByRole("button", {
			name: "Retry",
		});

		await expect(result).toBe(expectedResult);
	},
};

/** The failed chip in the dark theme. */
export const FailedDark: Story = { ...Failed, globals: { theme: "dark" } };

/** A company that reports in another currency, and so draws no line. */
export const OtherCurrency: Story = {
	args: {
		ticker: "SAP",
		name: "SAP SE",
		slot: 3,
		status: { kind: "other-currency", currency: "EUR" },
	},
};

/** A ticker of no company: a dashed chip with no swatch. */
export const UnknownTicker: Story = {
	args: { ticker: "ZZZZ", name: undefined, status: { kind: "unknown" } },
};

/** The unknown ticker in the dark theme. */
export const UnknownTickerDark: Story = {
	...UnknownTicker,
	globals: { theme: "dark" },
};

/** A company of the focus: its body is pressed. */
export const Focused: Story = {
	args: {
		focus: {
			pressed: true,
			faded: false,
			onToggle: fn(),
			onClear: fn(),
			onPreview: fn(),
		},
	},
};

/** A company outside the focus: its body fades. */
export const Faded: Story = {
	args: {
		focus: {
			pressed: false,
			faded: true,
			onToggle: fn(),
			onClear: fn(),
			onPreview: fn(),
		},
	},
};

/** The focused chip in the dark theme. */
export const FocusedDark: Story = { ...Focused, globals: { theme: "dark" } };

/** The Escape that clears the focus does nothing else on the page, such as leave feedback mode. */
export const EscapeStaysWithTheFocus: Story = {
	...Focused,
	play: async ({ canvasElement }) => {
		const expectedResult = true;

		const result = !fireEvent.keyDown(
			within(canvasElement).getByRole("button", { pressed: true }),
			{ key: "Escape" },
		);

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a click on the body of the chip toggles the focus. */
export const Toggle: Story = {
	...Faded,
	play: async ({ args, canvasElement }) => {
		const expectedResult = 1;

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "APPLE INC." }),
		);
		const onToggle = args.focus?.onToggle as ReturnType<typeof fn> | undefined;
		const result = onToggle?.mock.calls.length ?? 0;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: pressing × removes the company. */
export const Remove: Story = {
	play: async ({ args, canvasElement }) => {
		const expectedResult = 1;

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Remove APPLE INC." }),
		);
		const result = (args.onRemove as ReturnType<typeof fn>).mock.calls.length;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: pressing "Retry" on a failed file loads it again. */
export const Retry: Story = {
	...Failed,
	play: async ({ args, canvasElement }) => {
		const expectedResult = 1;

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Retry" }),
		);
		const result =
			args.status.kind === "failed"
				? (args.status.onRetry as ReturnType<typeof fn>).mock.calls.length
				: 0;

		await expect(result).toBe(expectedResult);
	},
};
