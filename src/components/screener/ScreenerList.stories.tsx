import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import {
	SPARSE_SCREENER_ROW,
	STOPPED_FILER_SCREENER_ROW,
	STORY_SCREENER_ROWS,
} from "@/test/fixtures/screener/screener-rows";

import { DEFAULT_SORT, EMPTY_FILTERS } from "./screener.logic";
import { ScreenerList } from "./ScreenerList";

/**
 * The screener's results on a phone, where the table has no room. Each entry
 * holds the company and four figures under column heads that sort. The figures
 * with a filter come first.
 *
 * All stories render at a phone width on the gold fixture companies and one
 * company with missing figures.
 */
const meta: Meta<typeof ScreenerList> = {
	title: "Screener/ScreenerList",
	component: ScreenerList,
	tags: ["autodocs"],
	parameters: {
		layout: "padded",
	},
	globals: { viewport: { value: "mobile1", isRotated: false } },
	args: {
		rows: STORY_SCREENER_ROWS,
		matched: STORY_SCREENER_ROWS,
		filters: EMPTY_FILTERS,
		sortConfig: DEFAULT_SORT,
		onSort: fn(),
		onSelect: fn(),
	},
	argTypes: {
		rows: { control: { disable: true } },
		matched: { control: { disable: true } },
		filters: { control: { disable: true } },
		sortConfig: { control: { disable: true } },
		noMatches: { control: { disable: true } },
		className: { control: { disable: true } },
	},
	decorators: [
		(Story) => (
			<div className="max-w-sm">
				<Story />
			</div>
		),
	],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** No filter: revenue, growth, operating margin, and FCF margin, in the order of the names. */
export const Default: Story = {};

/** Filters on net debt and gross margin: the two figures come first. */
export const WithFilters: Story = {
	args: {
		filters: {
			search: "",
			ranges: {
				netDebt: { min: null, max: 0 },
				grossMarginTtm: { min: 0.4, max: null },
			},
		},
	},
};

/** The list sorts by growth. The arrow points down, from the largest value. */
export const SortedByGrowth: Story = {
	args: { sortConfig: { field: "revenueGrowthTtm", direction: "desc" } },
};

/** A company with missing figures, and one that reports in yen and stopped filing. */
export const MissingFiguresAndNotes: Story = {
	args: {
		rows: [
			SPARSE_SCREENER_ROW,
			{ ...STOPPED_FILER_SCREENER_ROW, currency: "JPY" },
		],
	},
};

/** A company with almost no revenue has a very long margin. It breaks onto a second line and stays in its column. */
export const VeryLongMargin: Story = {
	args: {
		rows: [{ ...SPARSE_SCREENER_ROW, operatingMarginTtm: -11_141.667 }],
	},
	play: async ({ canvasElement }) => {
		const expectedResult = { text: "−1114166.7%", overflow: 0 };

		const figure = within(canvasElement).getByText("−1114166.7%");
		const result = {
			text: figure.textContent,
			overflow: figure.scrollWidth - figure.clientWidth,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** One entry shows, and the medians still cover every company that matches. */
export const MediansCoverEveryMatch: Story = {
	args: {
		rows: STORY_SCREENER_ROWS.slice(0, 1),
		matched: STORY_SCREENER_ROWS,
	},
	play: async ({ canvasElement }) => {
		const label = within(canvasElement).getByText("Median of these companies");

		const expectedResult = "Revenue growth +20.1%";

		const result = label.nextElementSibling?.children[1].textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** The entry whose preview is open carries the thin accent mark. */
export const Selected: Story = {
	args: { selectedCik: "0000320193" },
};

/** The brand loader stands below the heads while the file loads. */
export const Loading: Story = {
	args: { rows: [], matched: [], loading: true },
};

/** No company matches. The heads stay, and one line stands in for the entries. */
export const NoMatches: Story = {
	args: { rows: [], matched: [] },
};

/** Each head and each entry is at least 44 px high, and no head widens the page. */
export const TapTargets: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = { tooLow: [], overflow: 0 };

		const targets = [
			...canvas
				.getAllByRole("button")
				.filter((button) => button.closest("li") === null),
			...canvas.getAllByRole("listitem"),
		];
		const page = canvasElement.ownerDocument.documentElement;
		const result = {
			tooLow: targets
				.filter((target) => target.getBoundingClientRect().height < 44)
				.map((target) => target.textContent),
			overflow: page.scrollWidth - page.clientWidth,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** A press on a head asks for the sort by its figure. */
export const SortsOnAHead: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "freeCashFlowMarginTtm";

		await userEvent.click(canvas.getByRole("button", { name: "FCF margin" }));
		const result = (args.onSort as ReturnType<typeof fn>).mock.lastCall?.[0];

		await expect(result).toBe(expectedResult);
	},
};

/** A tap on a figure selects the company, as a tap on its name does. */
export const SelectsOnATapOnAFigure: Story = {
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "0000320193";

		const entry = canvas
			.getByRole("button", { name: /^APPLE INC\./ })
			.closest("li");
		const box = entry?.querySelector("dd")?.getBoundingClientRect();
		// The topmost element at the figure takes a real tap.
		const target = canvasElement.ownerDocument.elementFromPoint(
			(box?.left ?? 0) + (box?.width ?? 0) / 2,
			(box?.top ?? 0) + (box?.height ?? 0) / 2,
		);
		await userEvent.click(target ?? canvasElement);
		const result = (args.onSelect as ReturnType<typeof fn>).mock.lastCall?.[0];

		await expect(result).toBe(expectedResult);
	},
};
