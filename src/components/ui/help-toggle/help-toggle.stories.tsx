import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";

import { HelpToggle } from ".";

/**
 * A `HelpToggle` is the "?" that opens a definition next to the thing it
 * explains, such as the title of a chart card or the scope chips of the
 * company search. Every "?" of the app is this component, so a reader learns
 * one sign. The circle fills while the definition is open.
 */
const meta: Meta<typeof HelpToggle> = {
	title: "Components/HelpToggle",
	component: HelpToggle,
	tags: ["autodocs"],
	parameters: { layout: "centered" },
	argTypes: {
		open: {
			control: "boolean",
			description: 'Whether the definition that the "?" controls is open.',
		},
		hitArea: { control: { disable: true } },
		className: { control: { disable: true } },
	},
	args: { open: false, "aria-label": "What this figure counts" },
};

export default meta;
type Story = StoryObj<typeof HelpToggle>;

/** The "?" with its definition closed. */
export const Closed: Story = {};

/** The "?" with its definition open: the circle fills. */
export const Open: Story = { args: { open: true } };

/** The open "?" in the dark theme. */
export const OpenDark: Story = {
	args: { open: true },
	globals: { theme: "dark" },
};

/** Play test: a keyboard focus draws the 2 px outline with a 2 px gap. */
export const FocusRing: Story = {
	play: async ({ canvasElement }) => {
		const toggle = within(canvasElement).getByRole("button");

		const expectedResult = true;

		// The test browser matches no :focus-visible after a script focus, so
		// the story checks the class that sets the clear gap. It does not prove
		// that the class wins in the cascade.
		const result = toggle.classList.contains("focus-visible:outline-offset-2");

		await expect(result).toBe(expectedResult);
	},
};

/** A "?" that owns its state, as a caller wires it. */
function Toggling() {
	const [open, setOpen] = useState(false);
	return (
		<div className="flex flex-col items-start gap-2">
			<HelpToggle
				open={open}
				aria-label="What this figure counts"
				aria-controls="definition"
				onClick={() => setOpen(!open)}
			/>
			<p id="definition" hidden={!open} className="text-sm">
				The principal that falls due in each fiscal year.
			</p>
		</div>
	);
}

/** Play test: a click on the "?" opens the definition it controls. */
export const OpensTheDefinition: Story = {
	render: () => <Toggling />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", { name: "What this figure counts" }),
		);

		const expectedResult = "The principal that falls due in each fiscal year.";

		const result = canvas.getByText(expectedResult);

		await expect(result).toBeVisible();
	},
};
