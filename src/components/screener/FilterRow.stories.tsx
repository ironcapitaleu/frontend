import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, fn, screen, userEvent, within } from "storybook/test";

import { STORY_SCREENER_ROWS } from "@/test/fixtures/screener/screener-rows";

import { FilterRow, type FilterRowProps } from "./FilterRow";
import { EMPTY_FILTERS } from "./screener.logic";

/** Holds the filters, so a story reacts to the row as the screener does. */
function StatefulFilterRow({
	filters: initial,
	onFiltersChange,
	stoppedFilersShown: initialShown,
	onStoppedFilersChange,
	...props
}: FilterRowProps) {
	const [filters, setFilters] = React.useState(initial);
	const [shown, setShown] = React.useState(initialShown);
	return (
		<FilterRow
			{...props}
			filters={filters}
			onFiltersChange={(update) => {
				onFiltersChange(update);
				setFilters(update);
			}}
			stoppedFilersShown={shown}
			onStoppedFilersChange={(next) => {
				onStoppedFilersChange(next);
				setShown(next);
			}}
		/>
	);
}

/**
 * The filter row of the screener on the seven story companies. Six fields
 * always show, and a filter on another field joins them while it is set. The
 * menu "More" ends the row.
 */
const meta: Meta<typeof FilterRow> = {
	title: "Screener/FilterRow",
	component: FilterRow,
	tags: ["autodocs"],
	render: (args) => <StatefulFilterRow {...args} />,
	args: {
		rows: STORY_SCREENER_ROWS,
		filters: EMPTY_FILTERS,
		onFiltersChange: fn(),
		stoppedFilersShown: false,
		onStoppedFilersChange: fn(),
	},
	argTypes: {
		rows: { control: { disable: true } },
		filters: { control: { disable: true } },
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

/** No filter is set. The six standing fields show, and "More". */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"Revenue",
			"Revenue growth",
			"Operating margin",
			"FCF margin",
			"Net debt",
			"Common shares, 1Y change",
			"More",
		];

		const result = within(canvasElement)
			.getAllByRole("button")
			.map((button) => button.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** The reader turns the switch in "More" on and off again. While it is on, the button says so. The switch never moves under the pointer. */
export const TurnsStoppedFilersOnAndOff: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = {
			moved: 0,
			on: "Moreincl. stopped filing",
			off: "More",
		};

		const more = within(canvasElement).getByRole("button", { name: "More" });
		await userEvent.click(more);
		const stoppedFilers = await screen.findByRole("switch");
		const left = () => Math.round(stoppedFilers.getBoundingClientRect().left);
		const leftBefore = left();
		await userEvent.click(stoppedFilers);
		// The menu follows its button after the first frame, so wait for the second.
		await new Promise((resolve) =>
			requestAnimationFrame(() => requestAnimationFrame(resolve)),
		);
		const moved = left() - leftBefore;
		await userEvent.keyboard("{Escape}");
		const on = more.textContent;
		await userEvent.click(more);
		await userEvent.click(await screen.findByRole("switch"));
		await userEvent.keyboard("{Escape}");
		const result = { moved, on, off: more.textContent };

		await expect(result).toEqual(expectedResult);
	},
};

/** The screener shows the companies that stopped filing. */
export const WithStoppedFilers: Story = { args: { stoppedFilersShown: true } };

/** Every company of the file stopped filing. Only "More" is left. */
export const NoCompany: Story = { args: { rows: [] } };

/** The data loads, so every button is out of use. */
export const Loading: Story = { args: { rows: null } };

/** A search and a filter on gross margin, a field that does not always show. */
export const WithSearchAndJoinedField: Story = {
	args: {
		filters: {
			search: "corp",
			ranges: { grossMarginTtm: { min: 0.4, max: null } },
		},
	},
	play: async ({ canvasElement }) => {
		const expectedResult = ["Search", "corp", "Gross margin≥ 40%"];

		const row = within(canvasElement);
		const result = [
			row.getByText("Search").textContent,
			row.getByText("corp").textContent,
			row.getByRole("button", { name: /^Gross margin/ }).textContent,
		];

		await expect(result).toEqual(expectedResult);
	},
};

/** A long search on a phone. The chip shortens it, so the × stays inside the chip. */
export const LongSearchOnAPhone: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	args: {
		filters: {
			search: "international business machines corporation",
			ranges: {},
		},
	},
	play: async ({ canvasElement }) => {
		const expectedResult = true;

		const remove = within(canvasElement).getByRole("button", {
			name: "Remove Search filter",
		});
		const chip = remove.closest('[data-slot="filter-chip"]') as HTMLElement;
		const result =
			remove.getBoundingClientRect().right <=
			chip.getBoundingClientRect().right;

		await expect(result).toBe(expectedResult);
	},
};

/** The reader clears a joined field in its own menu. The menu and its button stay. */
export const JoinedFieldStaysWhileOpen: Story = {
	args: {
		filters: {
			search: "",
			ranges: { grossMarginTtm: { min: 0.4, max: null } },
		},
	},
	play: async ({ canvasElement }) => {
		const expectedResult = { menu: true, button: "Gross margin" };

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: /^Gross margin/ }),
		);
		const menu = await screen.findByRole("dialog");
		await userEvent.click(within(menu).getByRole("button", { name: "Clear" }));
		const result = {
			menu: screen.queryByRole("dialog") !== null,
			button: [...canvasElement.querySelectorAll("button")].find((button) =>
				button.textContent?.startsWith("Gross margin"),
			)?.textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** A joined field without a filter goes when the reader opens another menu. */
export const JoinedFieldGoesWithTheNextMenu: Story = {
	args: JoinedFieldStaysWhileOpen.args,
	play: async ({ canvasElement }) => {
		const expectedResult = null;

		const row = within(canvasElement);
		await userEvent.click(row.getByRole("button", { name: /^Gross margin/ }));
		const menu = await screen.findByRole("dialog");
		await userEvent.click(within(menu).getByRole("button", { name: "Clear" }));
		await userEvent.keyboard("{Escape}");
		await userEvent.click(row.getByRole("button", { name: "Revenue" }));
		await screen.findByRole("dialog", { name: "Revenue" });
		const result = row.queryByText("Gross margin");

		await expect(result).toBe(expectedResult);
	},
};

/** "More" counts as another menu, so the joined field without a filter goes. */
export const JoinedFieldGoesWithMore: Story = {
	args: JoinedFieldStaysWhileOpen.args,
	play: async ({ canvasElement }) => {
		const expectedResult = null;

		const row = within(canvasElement);
		await userEvent.click(row.getByRole("button", { name: /^Gross margin/ }));
		const menu = await screen.findByRole("dialog");
		await userEvent.click(within(menu).getByRole("button", { name: "Clear" }));
		await userEvent.keyboard("{Escape}");
		await userEvent.click(row.getByRole("button", { name: "More" }));
		await screen.findByRole("switch");
		const result = row.queryByText("Gross margin");

		await expect(result).toBe(expectedResult);
	},
};

/** A phone width. The row stays on one line and scrolls sideways. */
export const Mobile: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const expectedResult = { lines: 1, scrolled: true };

		const row = within(canvasElement).getByRole("group", { name: "Filters" });
		const tops = within(row)
			.getAllByRole("button")
			.map((button) => button.getBoundingClientRect().top);
		// Deviation from TESTING.md §2.2: the box that scrolls has no role.
		const box = row.querySelector('[data-slot="filter-row"]') as HTMLElement;
		box.scrollLeft = 200;
		const result = {
			lines: new Set(tops).size,
			scrolled: box.scrollLeft > 0,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The reader opens the last menu on a phone. Only the row scrolls, never the page. */
export const MobileLastMenu: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const page = canvasElement.ownerDocument.documentElement;

		const expectedResult = { widerBy: 0, menuInView: true };

		const widthBefore = page.scrollWidth;
		const more = within(canvasElement).getByRole("button", { name: "More" });
		more.scrollIntoView({ inline: "center" });
		await userEvent.click(more);
		const menu = (await screen.findByRole("dialog")).getBoundingClientRect();
		const result = {
			widerBy: page.scrollWidth - widthBefore,
			menuInView: menu.left >= 0 && menu.right <= page.clientWidth,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** On a phone, a menu is a sheet at the bottom of the screen, as wide as the page. */
export const MobileMenuFromTheBottom: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const page = canvasElement.ownerDocument.documentElement;

		const expectedResult = { left: 0, right: page.clientWidth, below: 0 };

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Revenue" }),
		);
		const menu = await screen.findByRole("dialog", { name: "Revenue" });
		await Promise.all(menu.getAnimations().map(({ finished }) => finished));
		const { left, right, bottom } = menu.getBoundingClientRect();
		const result = {
			left,
			right,
			below: Math.round(
				bottom - (canvasElement.ownerDocument.defaultView?.innerHeight ?? 0),
			),
		};

		await expect(result).toEqual(expectedResult);
	},
};
