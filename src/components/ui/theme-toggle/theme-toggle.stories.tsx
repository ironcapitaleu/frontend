import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

import type { ThemeChoice } from "@/lib/theme/theme";

import { ThemeToggle } from "./theme-toggle";

/**
 * A stateful wrapper, so the trigger and the checked item follow the selection.
 */
function ThemeToggleStory({ initial }: { initial: ThemeChoice }) {
	const [choice, setChoice] = useState<ThemeChoice>(initial);

	return <ThemeToggle value={choice} onChange={setChoice} />;
}

/**
 * The `Theme Toggle` selects the dark, light, or system theme. Dark is the
 * default theme of the site and comes first. The system option follows the
 * operating system preference. The trigger names the active
 * choice, so the control reads clearly before it is opened.
 *
 * It is controlled: the checked item follows `value`, and each pick calls
 * `onChange`.
 */
const meta: Meta<typeof ThemeToggleStory> = {
	title: "Components/Theme Toggle",
	component: ThemeToggleStory,
	tags: ["autodocs"],
	parameters: {
		layout: "centered",
	},
	args: {
		initial: "dark",
	},
	argTypes: {
		initial: {
			control: "inline-radio",
			options: ["dark", "light", "system"],
		},
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

// ==========================================
// PLAYGROUND
// ==========================================

/**
 * Interactive playground for the theme toggle.
 */
export const Playground: Story = {};

// ==========================================
// STATE STORIES
// ==========================================

/**
 * The light theme selected.
 */
export const Light: Story = {
	args: { initial: "light" },
	argTypes: { initial: { control: { disable: true } } },
};

/**
 * The dark theme selected.
 */
export const Dark: Story = {
	args: { initial: "dark" },
	argTypes: { initial: { control: { disable: true } } },
};

/**
 * The system option selected, which follows the operating system preference.
 */
export const System: Story = {
	args: { initial: "system" },
	argTypes: { initial: { control: { disable: true } } },
};

// ==========================================
// INTERACTION TESTS
// ==========================================

/**
 * The open menu, showing all three options with the active one checked.
 */
export const MenuOpen: Story = {
	args: { initial: "system" },
	parameters: { controls: { disable: true } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "true";

		await userEvent.click(canvas.getByRole("button"));
		const system = await within(document.body).findByRole("menuitemradio", {
			name: "System",
		});
		const result = system.getAttribute("aria-checked");

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: picking an option from the menu moves the selection to it.
 */
export const SelectsThemeFromMenu: Story = {
	args: { initial: "system" },
	parameters: { controls: { disable: true } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "Theme: Dark";

		await userEvent.click(canvas.getByRole("button"));
		const dark = await within(document.body).findByRole("menuitemradio", {
			name: "Dark",
		});
		await userEvent.click(dark);
		const result = canvas.getByRole("button").getAttribute("aria-label");

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: the menu lists dark, light, then system.
 */
export const ListsDarkFirst: Story = {
	args: { initial: "dark" },
	parameters: { controls: { disable: true } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = ["Dark", "Light", "System"];

		await userEvent.click(canvas.getByRole("button"));
		const items = await within(document.body).findAllByRole("menuitemradio");
		const result = items.map((item) => item.textContent?.trim());

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: a pick closes the menu.
 */
export const ClosesAfterPick: Story = {
	args: { initial: "dark" },
	parameters: { controls: { disable: true } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button"));
		const light = await within(document.body).findByRole("menuitemradio", {
			name: "Light",
		});

		const expectedResult = "false";

		await userEvent.click(light);

		await waitFor(() =>
			expect(canvas.getByRole("button").getAttribute("aria-expanded")).toBe(
				expectedResult,
			),
		);
	},
};

/** Play test: the arrow key opens the menu and moves the focus to the first option. */
export const OpensWithArrowKey: Story = {
	args: { initial: "dark" },
	parameters: { controls: { disable: true } },
	play: async ({ canvasElement }) => {
		const expectedResult = "Dark";

		within(canvasElement).getByRole("button").focus();
		await userEvent.keyboard("{ArrowDown}");

		await waitFor(() =>
			expect(document.activeElement?.textContent?.trim()).toBe(expectedResult),
		);
	},
};
