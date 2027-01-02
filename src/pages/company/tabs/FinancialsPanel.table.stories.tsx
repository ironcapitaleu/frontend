import type { Meta } from "@storybook/react-vite";
import {
	expect,
	fireEvent,
	screen,
	userEvent,
	waitFor,
	within,
} from "storybook/test";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import {
	FINANCIALS_PANEL_META,
	type Story,
	WIDTHS,
	WidenNewestOnFirstDraw,
	apple,
	appleWithWideChild,
	hitsAboveAndBelow,
	incomeColumnsShown,
	incomeShowsSwitch,
	incomeSwitchBox,
	incomeTable,
	jpmorgan,
	lastPeriodHead,
	lastPeriodInView,
	microsoft,
	newestCell,
	nextFrames,
	pinnedHeaders,
	scrollAndSettle,
	snowflake,
	spokenPeriods,
	statementTableOf,
	trendsFitStory,
} from "../../../test/financialsPanelStories";
import { noOperatingIncomeCompanyFile } from "../../../test/fixtures/company/no-operating-income-company-file";
import { notReportedCompanyFile } from "../../../test/fixtures/company/not-reported-company-file";
import { FinancialsPanel } from "./FinancialsPanel";

/**
 * The table of the Financials panel on the gold company file of Apple: the
 * periods in view, the trend column, the toolbar, and the figures and trends
 * switch on a phone.
 */
const meta: Meta<typeof FinancialsPanel> = {
	...FINANCIALS_PANEL_META,
	title: "Pages/CompanyPage/FinancialsPanel/Table",
	component: FinancialsPanel,
	tags: ["autodocs"],
};

export default meta;

const noOperatingIncome = parseCompanyFile(noOperatingIncomeCompanyFile());
const noCash = parseCompanyFile(notReportedCompanyFile(["CashAndEquivalents"]));
const noEarningsPerShare = parseCompanyFile(
	notReportedCompanyFile(["EarningsPerShareBasic", "EarningsPerShareDiluted"]),
);

/**
 * Play test: Apple's quarterly income statement at 1280 px. Q4 FY2026 is a
 * derived quarter, so its revenue takes a dotted underline and reads as
 * derived, and its diluted EPS is a dimmed `—`.
 */
export const DerivedQuarter: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const table = incomeTable(canvasElement);
		const cellsOf = (name: string) =>
			newestCell(
				table.getByRole("rowheader", { name }).closest("tr") as HTMLElement,
			);

		const underline = getComputedStyle(
			canvas.getByText("114.5", { selector: "span" }),
		).textDecorationStyle;

		const expectedResult = {
			revenue: "114.5, derived",
			underline: "dotted",
			eps: "—no value",
			note: true,
		};

		const result = {
			revenue: cellsOf("Total revenue"),
			underline,
			eps: cellsOf("Diluted EPS, split-adjusted"),
			note: canvas.queryByText(/A dotted underline marks a figure/) !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's quarterly income statement at 1280 px. The trend of total
 * revenue draws the latest 12 quarters, not every quarter of the file.
 */
export const TrendOfLatestQuarters: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const row = incomeTable(canvasElement)
			.getByRole("rowheader", { name: "Total revenue" })
			.closest("tr") as HTMLElement;

		const expectedResult = 12;

		const result = row.querySelectorAll('[data-part="trend-bar"]').length;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's quarterly income statement at 390 px. The table scrolls
 * to its oldest quarter, and the column of the line names stays in place.
 */
export const ScrollsWithFixedLines: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", { name: "3Y, 12 quarters" }),
		);
		const container = canvasElement.querySelector(
			'[data-slot="table-container"]',
		) as HTMLElement;
		const name = incomeTable(canvasElement).getByRole("rowheader", {
			name: "Total revenue",
		});
		const before = name.getBoundingClientRect().left;
		container.scrollLeft = container.scrollWidth;

		const expectedResult = { scrolled: true, nameLeft: before };

		const result = await waitFor(() => {
			if (container.scrollLeft === 0) throw new Error("No scroll yet");
			return {
				scrolled: container.scrollLeft > 0,
				nameLeft: name.getBoundingClientRect().left,
			};
		});

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's quarterly income statement at 1280 px with 3Y of
 * quarters. The table is wider than its card, and the trend column sits at
 * the right edge of the card.
 */
export const TrendStaysAtRightEdge: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", { name: "3Y, 12 quarters" }),
		);
		const table = statementTableOf(canvasElement);
		const container = table.closest(
			'[data-slot="table-container"]',
		) as HTMLElement;
		const trend = within(table).getByRole("columnheader", { name: "Trend" });

		const expectedResult = { overflows: true, gapToRightEdge: 0 };

		const result = await waitFor(() => {
			if (container.scrollWidth <= container.clientWidth) {
				throw new Error("No overflow yet");
			}
			return {
				overflows: true,
				gapToRightEdge: Math.round(
					container.getBoundingClientRect().right -
						trend.getBoundingClientRect().right,
				),
			};
		});

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's quarterly income statement at 1280 px with 3Y of
 * quarters. The periods run from the oldest to the newest.
 */
export const OldestPeriodFirst: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "3Y, 12 quarters" }),
		);
		const periods = within(statementTableOf(canvasElement))
			.getAllByRole("button", { name: /^Q\d FY/ })
			.map((header) => header.firstChild?.textContent);

		const expectedResult = { first: "Q1 FY2024", last: "Q4 FY2026" };

		const result = { first: periods[0], last: periods.at(-1) };

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 390 px. The table opens scrolled so
 * that the newest period shows in full beside the line names.
 */
export const NewestPeriodInViewOnPhone: Story = {
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const table = statementTableOf(canvasElement);
		const container = table.parentElement as HTMLElement;
		const newest = within(table)
			.getAllByRole("button", { name: /^FY\d{4}/ })
			.at(-1)
			?.closest("th") as HTMLElement;
		const names = table.querySelector("thead th") as HTMLElement;

		const expectedResult = { leftOfEdge: true, rightOfNames: true };

		const result = await waitFor(() => {
			if (container.scrollLeft === 0) throw new Error("No scroll yet");
			const box = newest.getBoundingClientRect();
			return {
				leftOfEdge: box.right <= container.getBoundingClientRect().right + 1,
				rightOfNames: box.left >= names.getBoundingClientRect().right - 1,
			};
		});

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's annual income statement at 390 px. The last column,
 * TTM, shows in full beside the line names, so no figure loses its first
 * digits under them.
 */
export const LastPeriodBesideNamesOnPhone: Story = {
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			leftOfEdge: true,
			rightOfNames: true,
			noSliver: true,
		};

		const result = await lastPeriodInView(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's annual income statement at 360 px. The last column
 * shows in full beside the line names on a narrow phone too.
 */
export const LastPeriodBesideNamesOnNarrowPhone: Story = {
	globals: {
		viewport: { value: "narrowPhone", isRotated: false },
		theme: "light",
	},
	play: async ({ canvasElement }) => {
		const expectedResult = {
			leftOfEdge: true,
			rightOfNames: true,
			noSliver: true,
		};

		const result = await lastPeriodInView(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's quarterly income statement at 390 px. The newest
 * quarter shows in full beside the line names.
 */
export const LastQuarterBesideNamesOnPhone: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			leftOfEdge: true,
			rightOfNames: true,
			noSliver: true,
		};

		const result = await lastPeriodInView(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's annual income statement at 390 px, with research and
 * development ten thousand times its size, so that its figures are wider
 * than every total. After "Expand all" shows that line, the last column
 * still shows in full beside the line names, with no sliver beside them.
 */
export const LastPeriodBesideNamesAfterExpandOnPhone: Story = {
	args: { file: appleWithWideChild },
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		// Wait for the first scroll to the newest period.
		await lastPeriodInView(canvasElement);
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Expand all" }),
		);
		const expectedResult = {
			leftOfEdge: true,
			rightOfNames: true,
			noSliver: true,
		};

		const result = await waitFor(async () => {
			const view = await lastPeriodInView(canvasElement);
			if (!view.leftOfEdge || !view.noSliver) throw new Error("Not fitted");
			return view;
		}).catch(() => lastPeriodInView(canvasElement));

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's annual income statement at 390 px. The newest period
 * column widens in the same frame that the table scrolls to it, before the
 * browser sends that scroll event. The table still ends at the newest period.
 */
export const LastPeriodBesideNamesAfterLateWideningOnPhone: Story = {
	decorators: [
		(Story) => (
			<WidenNewestOnFirstDraw>
				<Story />
			</WidenNewestOnFirstDraw>
		),
	],
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			leftOfEdge: true,
			rightOfNames: true,
			noSliver: true,
		};

		const result = await waitFor(async () => {
			const view = await lastPeriodInView(canvasElement);
			if (!view.leftOfEdge || !view.noSliver) throw new Error("Not fitted");
			return view;
		}).catch(() => lastPeriodInView(canvasElement));

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's annual income statement at 390 px. The reader scrolls
 * left, the newest period column widens past what the line names can give up,
 * and the reader scrolls back to the place the table first showed. That place
 * is no longer the end, so a further widening leaves the table where the
 * reader put it.
 */
export const ReaderPlaceKeptAfterWideningOnPhone: Story = {
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		await lastPeriodInView(canvasElement);
		const table = statementTableOf(canvasElement);
		const container = table.parentElement as HTMLElement;
		const first = container.scrollLeft;
		await scrollAndSettle(container, first - 40);
		lastPeriodHead(table).style.paddingRight = "200px";
		await nextFrames(3);
		await scrollAndSettle(container, first);
		const expectedResult = first;

		lastPeriodHead(table).style.paddingRight = "232px";
		await nextFrames(3);
		const result = container.scrollLeft;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's quarterly income statement at 1280 px with 3Y of
 * quarters. The table is wider than its card, and the newest quarter shows
 * beside the trend column, not under it.
 */
export const NewestPeriodBesideTrend: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "3Y, 12 quarters" }),
		);
		const table = statementTableOf(canvasElement);
		const container = table.parentElement as HTMLElement;
		const newest = lastPeriodHead(table);
		const trend = within(table).getByRole("columnheader", { name: "Trend" });

		const expectedResult = true;

		const result = await waitFor(() => {
			if (container.scrollWidth <= container.clientWidth) {
				throw new Error("No overflow yet");
			}
			return (
				newest.getBoundingClientRect().right <=
				trend.getBoundingClientRect().left + 1
			);
		});

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 390 px. After Trends, Figures
 * scrolls the table back so that the newest period shows.
 */
export const FiguresReturnToNewestOnPhone: Story = {
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const group = within(incomeShowsSwitch(canvasElement));
		await userEvent.click(group.getByRole("button", { name: "Trends" }));
		await userEvent.click(group.getByRole("button", { name: "Figures" }));
		const table = statementTableOf(canvasElement);
		const container = table.parentElement as HTMLElement;
		const newest = lastPeriodHead(table);

		const expectedResult = true;

		const result = await waitFor(() => {
			if (container.scrollLeft === 0) throw new Error("No scroll yet");
			return (
				newest.getBoundingClientRect().right <=
				container.getBoundingClientRect().right + 1
			);
		});

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 390 px. After the reader scrolls
 * back to the oldest period and pins it, the table stays where the reader
 * left it.
 */
export const PinKeepsScrollOnPhone: Story = {
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const table = statementTableOf(canvasElement);
		const container = table.parentElement as HTMLElement;
		await waitFor(() => {
			if (container.scrollLeft === 0) throw new Error("Not at the end yet");
		});
		container.scrollLeft = 0;
		const oldest = within(table).getAllByRole("button", {
			name: /^FY\d{4}/,
		})[0] as HTMLElement;
		fireEvent.click(oldest);

		const expectedResult = { pinned: "true", scrollLeft: 0 };

		const result = {
			pinned: oldest.getAttribute("aria-pressed"),
			scrollLeft: container.scrollLeft,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's quarterly income statement at 390 px. Each switch of
 * the toolbar fills a row of its own, with the same left and right edges.
 */
export const ToolbarRowsOnPhone: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const boxes = ["Periods shown", "Columns shown"].map((name) =>
			incomeSwitchBox(canvasElement, name),
		);

		const expectedResult = { sameEdges: true, ownRows: true };

		const result = {
			sameEdges: boxes.every(
				(box) =>
					Math.abs(box.left - boxes[0].left) < 1 &&
					Math.abs(box.right - boxes[0].right) < 1,
			),
			ownRows: boxes.every(
				(box, index) => index === 0 || box.top >= boxes[index - 1].bottom,
			),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 390 px. The switch items keep the
 * height they have on a desktop and the text size of the line names, and
 * an invisible layer makes each tap target at least 44 px tall. "Expand all"
 * and "Download all periods (CSV)" are at least 44 px tall too.
 */
export const ToolbarInScaleOnPhone: Story = {
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const region = incomeShowsSwitch(canvasElement).closest(
			'[role="region"]',
		) as HTMLElement;
		const items = [
			...region.querySelectorAll<HTMLElement>("[data-slot=toggle-group-item]"),
		];
		const table = incomeTable(canvasElement);
		const actions = [
			table.getByRole("button", { name: "Expand all" }),
			table.getByRole("button", { name: "Download all periods (CSV)" }),
		];
		const lineName = getComputedStyle(
			table.getByText("Total revenue"),
		).fontSize;

		const expectedResult = {
			found: true,
			compact: true,
			inScale: true,
			tappable: true,
		};

		const result = {
			found: items.length > 0,
			compact: items.every((item) => item.getBoundingClientRect().height < 40),
			inScale: items.every(
				(item) => getComputedStyle(item).fontSize === lineName,
			),
			tappable:
				items.every(hitsAboveAndBelow) &&
				actions.every((action) => action.getBoundingClientRect().height >= 44),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 390 px. "Expand all" and "Download
 * all periods (CSV)" sit on one line under the table.
 */
export const ToolbarActionsUnderTableOnPhone: Story = {
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = incomeTable(canvasElement);
		const table = card.getByRole("table").getBoundingClientRect();
		const expand = card
			.getByRole("button", { name: "Expand all" })
			.getBoundingClientRect();
		const csv = card
			.getByRole("button", { name: "Download all periods (CSV)" })
			.getBoundingClientRect();

		const expectedResult = { underTable: true, oneLine: true };

		const result = {
			underTable: expand.top >= table.bottom,
			oneLine: Math.abs(expand.top - csv.top) < 1,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 1280 px. The span chips, "Expand all",
 * and "Download all periods (CSV)" share one line above the table.
 */
export const ToolbarOneLineOnDesktop: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = incomeTable(canvasElement);
		const centers = [
			incomeSwitchBox(canvasElement, "Periods shown"),
			card.getByRole("button", { name: "Expand all" }).getBoundingClientRect(),
			card
				.getByRole("button", { name: "Download all periods (CSV)" })
				.getBoundingClientRect(),
		].map((box) => box.top + box.height / 2);

		const expectedResult = true;

		const result = centers.every((center) => Math.abs(center - centers[0]) < 2);

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 390 px. A phone opens on the
 * figures, and the trend column hides.
 */
export const FiguresFirstOnPhone: Story = {
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = { trend: false, period: true };

		const result = incomeColumnsShown(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 390 px. "Trends" swaps the periods
 * for the trend column.
 */
export const TrendsOnPhone: Story = {
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		await userEvent.click(
			within(incomeShowsSwitch(canvasElement)).getByRole("button", {
				name: "Trends",
			}),
		);

		const expectedResult = { trend: true, period: false };

		const result = incomeColumnsShown(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 390 px. In Trends the periods hide
 * and the trend is a picture, so the trend cell of a row speaks each shown
 * period and its figure to a screen reader, in the order of the hidden
 * period headers, oldest first.
 */
export const TrendsSpeakFiguresOnPhone: Story = {
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		await userEvent.click(
			within(incomeShowsSwitch(canvasElement)).getByRole("button", {
				name: "Trends",
			}),
		);
		const row = incomeTable(canvasElement)
			.getByRole("rowheader", { name: "Total revenue" })
			.closest("tr") as HTMLElement;
		const trendCell = row.querySelector("td:last-child") as HTMLElement;
		const headers = [
			...(row.closest("table") as HTMLElement).querySelectorAll("thead th"),
		].slice(1, -1);

		const expectedResult = headers.map(
			(header) => header.textContent?.match(/^(FY\d{4}|TTM)/)?.[1],
		);

		const result = spokenPeriods(trendCell);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 1280 px with Trends picked, as when a
 * phone turns wide. The period columns show, so the trend cell speaks no
 * figures and a screen reader hears each figure once.
 */
export const TrendsSpeakNoFiguresOnDesktop: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		// The switch hides from 768 px, so a user event cannot reach it.
		fireEvent.click(
			within(incomeShowsSwitch(canvasElement)).getByRole("button", {
				hidden: true,
				name: "Trends",
			}),
		);
		const row = incomeTable(canvasElement)
			.getByRole("rowheader", { name: "Total revenue" })
			.closest("tr") as HTMLElement;
		const trendCell = row.querySelector("td:last-child") as HTMLElement;

		const expectedResult: string[] = [];

		const result = await waitFor(() => {
			if (trendCell.querySelector("span") === null) {
				throw new Error("No spoken text yet");
			}
			return spokenPeriods(trendCell);
		});

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 390 px. After "Trends", the
 * choice holds when the reader moves to the cash flow statement.
 */
export const TrendsHoldAcrossStatementsOnPhone: Story = {
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			within(incomeShowsSwitch(canvasElement)).getByRole("button", {
				name: "Trends",
			}),
		);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));

		const expectedResult = "true";

		const result = within(canvas.getByRole("region", { name: "2.1 Cash Flow" }))
			.getByRole("button", { name: "Trends" })
			.getAttribute("aria-pressed");

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 390 px in Trends. A tap on the bar
 * of the newest year pins that year, though its header hides.
 */
export const TapBarInTrendsOnPhone: Story = {
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		await userEvent.click(
			within(incomeShowsSwitch(canvasElement)).getByRole("button", {
				name: "Trends",
			}),
		);
		const bars = incomeTable(canvasElement)
			.getByRole("rowheader", { name: "Total revenue" })
			.closest("tr")
			?.querySelectorAll('[data-part="trend"] g[data-period]');
		const newest = bars?.[bars.length - 1] as SVGGElement;
		fireEvent.pointerDown(newest, { pointerType: "touch" });
		fireEvent.click(newest);

		const expectedResult = ["FY2026Sep 2026"];

		const result = pinnedHeaders(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's cash flow statement at 390 px, with every line open. Its
 * long line names leave the least room, and the trends still fit the card
 * with no sideways scroll.
 */
export const TrendsFitOnPhone = trendsFitStory(apple, "Cash flow");

/**
 * Play test: the balance sheet of JPMorgan at 390 px, with every line open. It
 * holds the deepest rows, and the trends still fit the card.
 */
export const DeepTrendsFitOnPhone = trendsFitStory(jpmorgan, "Balance sheet");

/**
 * Play test: Apple's income statement at 1280 px. The table shows the periods
 * and the trend, so the "Figures | Trends" switch hides.
 */
export const NoFiguresSwitchOnDesktop: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = { trend: true, period: true, switch: false };

		const result = {
			...incomeColumnsShown(canvasElement),
			switch: incomeShowsSwitch(canvasElement).checkVisibility(),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Opens the cash flow of the story, and returns its table. */
async function cashFlowTable(canvasElement: HTMLElement) {
	await userEvent.click(
		within(canvasElement).getByRole("button", { name: "Cash flow" }),
	);
	return within(canvasElement).getByRole("table", { name: "2.1 Cash Flow" });
}

/** Returns the TTM cell of the row `name` in the income statement. */
function ttmCellOf(canvasElement: HTMLElement, name: string) {
	const row = incomeTable(canvasElement)
		.getByRole("rowheader", { name })
		.closest("tr") as HTMLElement;
	return [...row.querySelectorAll("td")].slice(-2)[0];
}

/** The title and the value of the open view of the filed facts. */
async function openFacts() {
	const dialog = await screen.findByRole("dialog");
	return [
		within(dialog).getByRole("heading", { level: 2 }).textContent,
		dialog.querySelector('[aria-live="polite"]')?.textContent,
	];
}

/**
 * Play test: the quarterly cash flow of Snowflake at 390 px. A press on the
 * capital expenditures of Q4 FY2026 opens the facts of that value.
 */
export const CellOpensFacts: Story = {
	args: { file: snowflake, period: "quarterly" },
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const table = within(await cashFlowTable(canvasElement));
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Expand all" }),
		);
		const row = table
			.getByRole("rowheader", { name: "Capital expenditures" })
			.closest("tr") as HTMLElement;

		const expectedResult = ["Capital expenditures, Q4 FY2026", "$16,069,000"];

		await userEvent.click(
			row.querySelector("td:nth-last-child(2)") as HTMLElement,
		);
		const result = await openFacts();

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: the annual cash flow of Snowflake at 1280 px, by keyboard. "Facts"
 * opens the newest value of the first row.
 */
export const FactsByKeyboard: Story = {
	args: { file: snowflake },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		await cashFlowTable(canvasElement);
		const card = within(canvasElement).getByRole("region", { name: /^2\.1 / });

		const expectedResult = ["Operating cash flow, FY2026", "$1,221,942,000"];

		within(card).getByRole("button", { name: "Facts" }).focus();
		await userEvent.keyboard("{Enter}");
		const result = await openFacts();

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Microsoft's annual income statement at 1280 px. A click on a
 * selected figure opens no view. A click on the TTM revenue opens the sum of
 * four quarters.
 */
export const TtmCellOpensFacts: Story = {
	args: { file: microsoft },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const ttm = ttmCellOf(canvasElement, "Total revenue");

		const expectedResult = {
			selected: false,
			ttm: ["Total revenue, TTM", "$346,445,000,000"],
		};

		window.getSelection()?.selectAllChildren(ttm);
		fireEvent.click(ttm);
		await nextFrames(2);
		const opensWhenSelected = screen.queryByRole("dialog") !== null;
		window.getSelection()?.removeAllRanges();
		fireEvent.click(ttm);
		const result = { selected: opensWhenSelected, ttm: await openFacts() };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Microsoft's annual income statement at 1280 px. A click on "Other income" opens the lines behind the row. */
export const OtherRowOpensFacts: Story = {
	args: { file: microsoft },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = ["Other income, TTM", "$17,618,000,000"];

		fireEvent.click(ttmCellOf(canvasElement, "Other income"));
		const result = await openFacts();

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: a company that reports no operating income, at 1280 px. The table
 * has no such row, and the line under it names and links the annual report that proves it.
 */
export const NoOperatingIncome: Story = {
	args: { file: noOperatingIncome },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const link = await within(canvasElement).findByRole("link", {
			name: /latest annual report/,
		});

		const expectedResult = {
			line: "Operating income: not reported in the latest annual report↗ 0000320193-26-000026, opens SEC EDGAR.",
			href: "https://www.sec.gov/Archives/edgar/data/320193/000032019326000026/0000320193-26-000026-index.htm",
		};

		const result = {
			line: link.closest("p")?.textContent,
			href: link.getAttribute("href"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: the balance sheet of a company whose cash is all restricted, at
 * 1280 px. The line under the table names the cash.
 */
export const NoCash: Story = {
	args: { file: noCash },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult =
			"Cash and equivalents: not reported in the latest annual report↗ 0000320193-26-000026, opens SEC EDGAR.";

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Balance sheet" }),
		);
		const link = await within(canvasElement).findByRole("link", {
			name: /latest annual report/,
		});
		const result = link.closest("p")?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: the income statement of a company without shares, at 390 px, in
 * the dark theme. The line under the table names both earnings per share.
 */
export const NoEarningsPerShare: Story = {
	args: { file: noEarningsPerShare },
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult =
			"Basic EPS · Diluted EPS: not reported in the latest annual report↗ 0000320193-26-000026, opens SEC EDGAR.";

		const link = await within(canvasElement).findByRole("link", {
			name: /latest annual report/,
		});
		const result = link.closest("p")?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: a company that reports no operating income, at 390 px, in the dark
 * theme. The link to the report stays in one piece at each width of the line, and
 * a tap 20 px above or below its centre still lands on it. The widths break the
 * text at each place near the link, whatever font the browser has.
 */
export const NoOperatingIncomeOnPhone: Story = {
	args: { file: noOperatingIncome },
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const link = await within(canvasElement).findByRole("link", {
			name: /latest annual report/,
		});

		const line = link.closest("p") as HTMLElement;
		const widths = Array.from({ length: 21 }, (_, step) => 150 + step * 10);

		const expectedResult = widths.map((width) => ({
			width,
			pieces: 1,
			tappable: true,
		}));

		const result = widths.map((width) => {
			line.style.width = `${width}px`;
			return {
				width,
				pieces: link.getClientRects().length,
				tappable: hitsAboveAndBelow(link),
			};
		});
		line.style.removeProperty("width");

		await expect(result).toEqual(expectedResult);
	},
};
