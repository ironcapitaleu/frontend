import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { CapitalRatioStrip } from "./CapitalRatioStrip";
import { capitalRatios } from "./capitalRatios";

const tiles = capitalRatios(parseCompanyFile(goldCompanyFiles.AAPL));

/** The widths of DESIGN.md §8: a phone at 390 px and a desktop at 1280 px. */
const VIEWPORTS = {
	phone: {
		name: "Phone",
		styles: { width: "390px", height: "844px" },
		type: "mobile",
	},
	desktop: {
		name: "Desktop",
		styles: { width: "1280px", height: "1024px" },
		type: "desktop",
	},
} as const;

const desktop = { viewport: { value: "desktop", isRotated: false } };
const phone = { viewport: { value: "phone", isRotated: false } };

/**
 * The six ratios of Apple, each with a "?" that opens how the ratio is
 * calculated and what it means. The stories open a text at 1280 px and at
 * 390 px, in both themes.
 */
const meta: Meta<typeof CapitalRatioStrip> = {
	title: "Pages/CompanyPage/CapitalRatioStrip",
	component: CapitalRatioStrip,
	tags: ["autodocs"],
	args: { tiles },
	parameters: { viewport: { options: VIEWPORTS } },
	decorators: [
		(Story) => (
			<div className="p-4">
				<Story />
			</div>
		),
	],
};

export default meta;
type Story = StoryObj<typeof CapitalRatioStrip>;

/** The "?" of the ratio named `label`. */
function helpOf(canvasElement: HTMLElement, label: string): HTMLElement {
	return within(canvasElement).getByRole("button", {
		name: `What ${label} shows`,
	});
}

/** The text that is open under the strip, or `null` when none is, and the ratios whose "?" is filled. */
function openText(canvasElement: HTMLElement) {
	const toggles = within(canvasElement).getAllByRole("button");
	const panel = document.getElementById(
		toggles[0].getAttribute("aria-controls") ?? "",
	);
	return {
		text:
			panel?.querySelector(":scope > div:not([inert])")?.textContent ?? null,
		filled: toggles
			.filter((toggle) => toggle.getAttribute("aria-expanded") === "true")
			.map((toggle) => toggle.getAttribute("aria-label")),
	};
}

/** The text of the ratio named `label`. */
function explainerOf(label: string): string | undefined {
	return tiles.find((tile) => tile.label === label)?.explainer;
}

/** The strip at 1280 px, in the light theme, with every text closed. */
export const Closed: Story = {
	globals: { ...desktop, theme: "light" },
};

/** Play test: at 1280 px, a click on the "?" of interest coverage opens its text. */
export const OpensByPointer: Story = {
	globals: { ...desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			text: explainerOf("Interest coverage"),
			filled: ["What Interest coverage shows"],
		};

		await userEvent.click(helpOf(canvasElement, "Interest coverage"));
		const result = openText(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: at 1280 px, in the dark theme, a second click on the "?" closes the text. */
export const ClosesByPointer: Story = {
	globals: { ...desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const help = helpOf(canvasElement, "Interest coverage");

		const expectedResult = {
			first: explainerOf("Interest coverage"),
			second: { text: null, filled: [] },
		};

		await userEvent.click(help);
		const first = openText(canvasElement).text;
		await userEvent.click(help);
		const result = { first, second: openText(canvasElement) };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: at 390 px, `Enter` on the "?" that `Tab` reaches first opens the text of debt to equity. */
export const OpensByKeyboard: Story = {
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			text: explainerOf("Debt to equity"),
			filled: ["What Debt to equity shows"],
		};

		await userEvent.tab();
		await userEvent.keyboard("{Enter}");
		const result = openText(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: at 390 px, `Enter` and then `Space` on the "?" opens the text and closes it. */
export const ClosesByKeyboard: Story = {
	globals: { ...phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			first: explainerOf("Debt to equity"),
			second: { text: null, filled: [] },
		};

		await userEvent.tab();
		await userEvent.keyboard("{Enter}");
		const first = openText(canvasElement).text;
		await userEvent.keyboard(" ");
		const result = { first, second: openText(canvasElement) };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: at 390 px, in the dark theme, the "?" of net debt swaps the open text of debt to equity for its own. */
export const KeepsOneTextOpen: Story = {
	globals: { ...phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			text: explainerOf("Net debt"),
			filled: ["What Net debt shows"],
		};

		await userEvent.click(helpOf(canvasElement, "Debt to equity"));
		await userEvent.click(helpOf(canvasElement, "Net debt"));
		const result = openText(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** The height in px at the bottom of the screen that the feedback button covers. */
const FEEDBACK_BUTTON = 68;

/** Whether the panel under the strip has unfolded and lies inside the screen, above the feedback button. */
function panelShows(canvasElement: HTMLElement): boolean {
	const toggle = within(canvasElement).getAllByRole("button")[0];
	const panel = document.getElementById(
		toggle.getAttribute("aria-controls") ?? "",
	);
	const { top, bottom, height } =
		panel?.getBoundingClientRect() ?? new DOMRect();
	return (
		height > 40 && top >= 0 && bottom <= window.innerHeight - FEEDBACK_BUTTON
	);
}

/** Play test: at 390 px, with the strip at the bottom of the screen, the page scrolls to a text that opens and to a text that replaces it. */
export const ScrollsToTheText: Story = {
	globals: { ...phone, theme: "light" },
	decorators: [
		(Story) => (
			<div className="py-[90vh]">
				<Story />
			</div>
		),
	],
	play: async ({ canvasElement }) => {
		const expectedResult = { opened: true, swapped: true };

		const putHelpAtBottom = (label: string) => {
			const help = helpOf(canvasElement, label);
			help.scrollIntoView({ block: "end" });
			return help;
		};
		await userEvent.click(putHelpAtBottom("Debt to equity"));
		const opened = await waitFor(() => {
			if (!panelShows(canvasElement)) throw new Error("The text is off screen");
			return true;
		});
		await userEvent.click(putHelpAtBottom("Liabilities to assets"));
		const swapped = await waitFor(() => {
			if (!panelShows(canvasElement)) throw new Error("The text is off screen");
			return true;
		});
		const result = { opened, swapped };

		await expect(result).toEqual(expectedResult);
	},
};

/** The labels whose "?" stands on a line below the last word, in a page `width` px wide. */
function helpsAlone(canvasElement: HTMLElement, width: number): string[] {
	canvasElement.style.width = `${width}px`;
	return within(canvasElement)
		.getAllByRole("term")
		.filter((term) => {
			const lastWord = document.createRange();
			const help = within(term).getByRole("button");
			lastWord.selectNodeContents(help.previousSibling ?? term);
			return (
				help.getBoundingClientRect().top >
				lastWord.getBoundingClientRect().bottom - 4
			);
		})
		.map((term) => `${term.textContent} at ${width} px`);
}

/** Checks that no "?" stands alone on a line in a page of each of `widths`. */
const keepsHelpWithLastWord =
	(widths: readonly number[]): Story["play"] =>
	async ({ canvasElement }) => {
		const expectedResult: string[] = [];

		const result = widths.flatMap((width) => helpsAlone(canvasElement, width));
		canvasElement.style.width = "";

		await expect(result).toEqual(expectedResult);
	};

/** Play test: in two columns, the "?" stays on the line of the last word at seven phone widths. */
export const KeepsHelpWithLastWordOnPhone: Story = {
	globals: { ...phone, theme: "light" },
	play: keepsHelpWithLastWord([320, 340, 360, 375, 390, 414, 430]),
};

/** Play test: in six columns, the "?" stays on the line of the last word at four desktop widths. */
export const KeepsHelpWithLastWordOnDesktop: Story = {
	globals: { ...desktop, theme: "light" },
	play: keepsHelpWithLastWord([1040, 1100, 1180, 1280]),
};

/** The open text at 1280 px, in the dark theme. */
export const OpenDark: Story = {
	...OpensByPointer,
	globals: { ...desktop, theme: "dark" },
};
