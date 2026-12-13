import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, fn, userEvent, within } from "storybook/test";

import ErrorPage from "./ErrorPage";

/**
 * The error page, shown in place of a page that threw while it rendered. The
 * roof of the mark has slipped off the pillars. "Try again" renders the page
 * again, and the links lead to the Screener and home. Wrapped in a
 * `MemoryRouter` because the links are react-router `<Link>`s.
 */
const meta: Meta<typeof ErrorPage> = {
	title: "Pages/ErrorPage",
	component: ErrorPage,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	args: { onRetry: fn() },
	decorators: [
		(Story) => (
			<MemoryRouter>
				<div className="min-h-screen flex flex-col">
					<Story />
				</div>
			</MemoryRouter>
		),
	],
};

export default meta;
type Story = StoryObj<typeof ErrorPage>;

/** The full error page. */
export const Default: Story = {};

/**
 * Play test: "Try again" calls `onRetry`.
 */
export const RetriesOnClick: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = 1;

		await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
		const result = (args.onRetry as ReturnType<typeof fn>).mock.calls.length;

		await expect(result).toBe(expectedResult);
	},
};
