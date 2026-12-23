import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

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

		const expectedResult = { text: null, filled: [] };

		await userEvent.click(help);
		await userEvent.click(help);
		const result = openText(canvasElement);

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
		const expectedResult = { text: null, filled: [] };

		await userEvent.tab();
		await userEvent.keyboard("{Enter}");
		await userEvent.keyboard(" ");
		const result = openText(canvasElement);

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

/** The open text at 1280 px, in the dark theme. */
export const OpenDark: Story = {
	...OpensByPointer,
	globals: { ...desktop, theme: "dark" },
};
