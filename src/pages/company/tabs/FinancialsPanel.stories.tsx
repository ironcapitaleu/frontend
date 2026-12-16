import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";

import { PeriodSwitch } from "../../../components/company/PeriodSwitch";
import type {
	CompanyFile,
	FinancialsBlock,
} from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { COMPANY_TABS, type PeriodView } from "../../../lib/company/tabs";
import { pointerOnBar } from "../../../test/barPointer";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { FinancialsPanel } from "./FinancialsPanel";
import { STATEMENTS, type StatementKey } from "./statementTable";
import { STATEMENT_TREES } from "./statementTree";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const microsoft = parseCompanyFile(goldCompanyFiles.MSFT);
const metaPlatforms = parseCompanyFile(goldCompanyFiles.META);
const nvidia = parseCompanyFile(goldCompanyFiles.NVDA);
const appleWithWideChild = parseCompanyFile(
	widenResearch(goldCompanyFiles.AAPL),
);

/**
 * The widths of DESIGN.md §8: a phone at 390 px and a desktop at 1280 px,
 * plus a narrow phone at 360 px.
 */
const VIEWPORTS = {
	phone: {
		name: "Phone",
		styles: { width: "390px", height: "844px" },
		type: "mobile",
	},
	narrowPhone: {
		name: "Narrow phone",
		styles: { width: "360px", height: "780px" },
		type: "mobile",
	},
	desktop: {
		name: "Desktop",
		styles: { width: "1280px", height: "1024px" },
		type: "desktop",
	},
} as const;

const WIDTHS = {
	desktop: { viewport: { value: "desktop", isRotated: false } },
	phone: { viewport: { value: "phone", isRotated: false } },
} as const;

/**
 * The Financials panel on the gold company file of Apple: the statement
 * switch, the Annual / Quarterly switch, the "Download all periods (CSV)" button, and the
 * cards of each statement. The cash flow adds the cash bridge and free cash
 * flow against another measure. Each statement shows annual and quarterly, in
 * both themes, at 1280 px and at 390 px.
 */
const meta: Meta<typeof FinancialsPanel> = {
	title: "Pages/CompanyPage/FinancialsPanel",
	component: FinancialsPanel,
	tags: ["autodocs"],
	args: { tab: COMPANY_TABS[1], file: apple, period: "annual" },
	parameters: { viewport: { options: VIEWPORTS } },
	render: (args) => (
		<FinancialsPanel
			{...args}
			periodSwitch={<PeriodSwitch value={args.period} onChange={() => {}} />}
		/>
	),
	decorators: [
		(Story) => (
			<div className="p-4">
				<Story />
			</div>
		),
	],
};

export default meta;
type Story = StoryObj<typeof FinancialsPanel>;

/**
 * The caption of card 2.1 for Apple in each view and width. A desktop opens
 * with 5Y or 2Y, and a phone with 3Y or 1Y.
 */
const TABLE_CAPTIONS: Record<
	PeriodView,
	Record<keyof typeof WIDTHS, string>
> = {
	annual: {
		desktop: "FY2022 to FY2026 · USD billions",
		phone: "FY2024 to FY2026 · USD billions",
	},
	quarterly: {
		desktop: "Q1 FY2025 to Q4 FY2026 · USD billions",
		phone: "Q1 FY2026 to Q4 FY2026 · USD billions",
	},
};

/** The title of card 2.2 at the start: the rows that each statement ticks first. */
const CHART_TITLES: Record<StatementKey, string> = {
	income: "2.2 Total revenue, Operating income, Net income",
	balance: "2.2 Total assets, Total liabilities, Shareholders’ equity",
	cashFlow: "2.2 Operating cash flow, Investing cash flow, Financing cash flow",
};

/** The card titles of each statement, top to bottom. The first card is the table. */
function cardTitles(statement: StatementKey, title: string): string[] {
	const top = [`2.1 ${title}`, CHART_TITLES[statement]];
	if (statement === "cashFlow") {
		return [...top, "2.3 Cash Bridge", "2.4 Free Cash Flow vs Net Income"];
	}
	if (statement === "balance") {
		return [...top, "2.3 What It Owns and Owes", "2.4 Change in a Year"];
	}
	return [...top, "2.3 Revenue to Net Income", "2.4 Cost Structure"];
}

/**
 * A story of `statement` in `view`, in `theme` at `width`. Its play test
 * first presses another statement, then this one. It checks that this
 * statement is pressed, the titles of its cards, and the caption of the
 * table, which names the periods of the view.
 */
function statementStory(
	statement: StatementKey,
	view: PeriodView,
	theme: "light" | "dark",
	width: keyof typeof WIDTHS,
): Story {
	const { label, title } =
		STATEMENTS.find(({ key }) => key === statement) ?? STATEMENTS[0];
	const other =
		STATEMENTS.find(({ key }) => key !== statement) ?? STATEMENTS[0];
	return {
		args: { period: view },
		globals: { ...WIDTHS[width], theme },
		play: async ({ canvasElement }) => {
			const canvas = within(canvasElement);
			await userEvent.click(canvas.getByRole("button", { name: other.label }));
			await userEvent.click(canvas.getByRole("button", { name: label }));
			const titles = cardTitles(statement, title);
			const card = canvas.getByRole("region", { name: titles[0] });

			const expectedResult = {
				pressed: "true",
				titles,
				caption: TABLE_CAPTIONS[view][width],
			};

			const result = {
				pressed: canvas
					.getByRole("button", { name: label })
					.getAttribute("aria-pressed"),
				titles: canvas
					.getAllByRole("heading", { level: 2 })
					.map((heading) => heading.textContent),
				caption: card.querySelector('[data-slot="card-description"]')
					?.textContent,
			};

			await expect(result).toEqual(expectedResult);
		},
	};
}

/**
 * Play test: pressing the statement that is already pressed keeps it
 * pressed, so one statement is always pressed.
 */
export const PressedStatementStays: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const income = canvas.getByRole("button", { name: "Income statement" });
		await userEvent.click(income);

		const expectedResult = "true";

		const result = income.getAttribute("aria-pressed");

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: in Apple's cash flow statement, the free cash flow row header
 * and figures of card 2.1 read in semibold, a step above the medium weight
 * of a subtotal.
 */
export const FreeCashFlowSemibold: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
		const table = canvas.getByRole("region", { name: "2.1 Cash Flow" });
		const header = await within(table).findByRole("rowheader", {
			name: "Free cash flow",
		});
		const figure = header.closest("tr")?.querySelector("td") ?? header;

		const expectedResult = ["600", "600"];

		const result = [header, figure].map(
			(element) => getComputedStyle(element).fontWeight,
		);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple's income statement by fiscal year at 1280 px, in the light theme. */
export const IncomeAnnual = statementStory(
	"income",
	"annual",
	"light",
	"desktop",
);
/** Apple's income statement by fiscal year at 1280 px, in the dark theme. */
export const IncomeAnnualDark = statementStory(
	"income",
	"annual",
	"dark",
	"desktop",
);
/** Apple's income statement by fiscal year at 390 px, in the light theme. */
export const IncomeAnnualOnPhone = statementStory(
	"income",
	"annual",
	"light",
	"phone",
);
/** Apple's income statement by fiscal year at 390 px, in the dark theme. */
export const IncomeAnnualOnPhoneDark = statementStory(
	"income",
	"annual",
	"dark",
	"phone",
);
/** Apple's income statement by quarter at 1280 px, in the light theme. */
export const IncomeQuarterly = statementStory(
	"income",
	"quarterly",
	"light",
	"desktop",
);
/** Apple's income statement by quarter at 1280 px, in the dark theme. */
export const IncomeQuarterlyDark = statementStory(
	"income",
	"quarterly",
	"dark",
	"desktop",
);
/** Apple's income statement by quarter at 390 px, in the light theme. */
export const IncomeQuarterlyOnPhone = statementStory(
	"income",
	"quarterly",
	"light",
	"phone",
);
/** Apple's income statement by quarter at 390 px, in the dark theme. */
export const IncomeQuarterlyOnPhoneDark = statementStory(
	"income",
	"quarterly",
	"dark",
	"phone",
);

/** Apple's balance sheet by fiscal year at 1280 px, in the light theme. */
export const BalanceAnnual = statementStory(
	"balance",
	"annual",
	"light",
	"desktop",
);
/** Apple's balance sheet by fiscal year at 1280 px, in the dark theme. */
export const BalanceAnnualDark = statementStory(
	"balance",
	"annual",
	"dark",
	"desktop",
);
/** Apple's balance sheet by fiscal year at 390 px, in the light theme. */
export const BalanceAnnualOnPhone = statementStory(
	"balance",
	"annual",
	"light",
	"phone",
);
/** Apple's balance sheet by fiscal year at 390 px, in the dark theme. */
export const BalanceAnnualOnPhoneDark = statementStory(
	"balance",
	"annual",
	"dark",
	"phone",
);
/** Apple's balance sheet by quarter at 1280 px, in the light theme. */
export const BalanceQuarterly = statementStory(
	"balance",
	"quarterly",
	"light",
	"desktop",
);
/** Apple's balance sheet by quarter at 1280 px, in the dark theme. */
export const BalanceQuarterlyDark = statementStory(
	"balance",
	"quarterly",
	"dark",
	"desktop",
);
/** Apple's balance sheet by quarter at 390 px, in the light theme. */
export const BalanceQuarterlyOnPhone = statementStory(
	"balance",
	"quarterly",
	"light",
	"phone",
);
/** Apple's balance sheet by quarter at 390 px, in the dark theme. */
export const BalanceQuarterlyOnPhoneDark = statementStory(
	"balance",
	"quarterly",
	"dark",
	"phone",
);

/** Apple's cash flow by fiscal year at 1280 px, in the light theme. */
export const CashFlowAnnual = statementStory(
	"cashFlow",
	"annual",
	"light",
	"desktop",
);
/** Apple's cash flow by fiscal year at 1280 px, in the dark theme. */
export const CashFlowAnnualDark = statementStory(
	"cashFlow",
	"annual",
	"dark",
	"desktop",
);
/** Apple's cash flow by fiscal year at 390 px, in the light theme. */
export const CashFlowAnnualOnPhone = statementStory(
	"cashFlow",
	"annual",
	"light",
	"phone",
);
/** Apple's cash flow by fiscal year at 390 px, in the dark theme. */
export const CashFlowAnnualOnPhoneDark = statementStory(
	"cashFlow",
	"annual",
	"dark",
	"phone",
);
/** Apple's cash flow by quarter at 1280 px, in the light theme. */
export const CashFlowQuarterly = statementStory(
	"cashFlow",
	"quarterly",
	"light",
	"desktop",
);
/** Apple's cash flow by quarter at 1280 px, in the dark theme. */
export const CashFlowQuarterlyDark = statementStory(
	"cashFlow",
	"quarterly",
	"dark",
	"desktop",
);
/** Apple's cash flow by quarter at 390 px, in the light theme. */
export const CashFlowQuarterlyOnPhone = statementStory(
	"cashFlow",
	"quarterly",
	"light",
	"phone",
);
/** Apple's cash flow by quarter at 390 px, in the dark theme. */
export const CashFlowQuarterlyOnPhoneDark = statementStory(
	"cashFlow",
	"quarterly",
	"dark",
	"phone",
);

/** The text of the newest cell of `row`. The last cell holds the trend. */
function newestCell(row: HTMLElement) {
	return within(row).getAllByRole("cell").at(-2)?.textContent;
}

/** Card 2.1 of the income statement, apart from the rows of the bridge in card 2.3. */
function incomeTable(canvasElement: HTMLElement) {
	return within(
		within(canvasElement).getByRole("region", {
			name: "2.1 Income Statement",
		}),
	);
}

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
 * Waits for the table of the income statement card to scroll, then tells
 * whether its last period column sits in full between the line names and
 * the right edge, and whether each period column is either in full view or
 * in full under the names, with no sliver beside them.
 */
async function lastPeriodInView(canvasElement: HTMLElement) {
	const table = statementTableOf(canvasElement);
	const container = table.parentElement as HTMLElement;
	const names = table.querySelector("thead th") as HTMLElement;
	return waitFor(() => {
		if (container.scrollLeft === 0) throw new Error("No scroll yet");
		const box = lastPeriodHead(table).getBoundingClientRect();
		const edge = names.getBoundingClientRect().right;
		const periods = [...table.querySelectorAll("thead th")]
			.slice(1)
			.map((cell) => cell.getBoundingClientRect())
			.filter((cell) => cell.width > 0);
		return {
			leftOfEdge: box.right <= container.getBoundingClientRect().right + 1,
			rightOfNames: box.left >= edge - 1,
			noSliver: periods.every(
				(cell) => cell.right <= edge + 1 || cell.left >= edge - 1,
			),
		};
	});
}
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
/** Scrolls `container` to `left` and waits until the browser has reported it. */
async function scrollAndSettle(container: HTMLElement, left: number) {
	container.scrollLeft = left;
	await nextFrames(3);
}
/** Waits for `count` animation frames. */
async function nextFrames(count: number) {
	for (let frame = 0; frame < count; frame++) {
		await new Promise((resolve) => requestAnimationFrame(resolve));
	}
}
/**
 * Widens the newest period column of the income statement in the commit that
 * first draws it. A parent runs its layout effect after the card has run its
 * own, so the card has already scrolled to the newest period.
 */
function WidenNewestOnFirstDraw({ children }: { children: ReactNode }) {
	const box = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const table = box.current && statementTableOf(box.current);
		if (!table) throw new Error("[MissingData] The story has no table");
		lastPeriodHead(table).style.paddingRight = "32px";
	}, []);
	return <div ref={box}>{children}</div>;
}
/**
 * A copy of the company file `raw` whose research and development line is
 * ten thousand times its size in each period.
 */
function widenResearch(raw: unknown): unknown {
	const file = structuredClone(raw) as {
		financials: Record<string, { lines: Record<string, (number | null)[]> }>;
	};
	const views = Object.values(file.financials).filter(
		(view) => view.lines.ResearchDevelopment,
	);
	// Without the wide line the story renders plain Apple, which never shows the bug.
	if (views.length === 0) {
		throw new Error(
			"[MissingData] The file has no research and development line",
		);
	}
	for (const view of views) {
		view.lines.ResearchDevelopment = view.lines.ResearchDevelopment.map(
			(value) => (value === null ? null : value * 10_000),
		);
	}
	return file;
}
/**
 * The header of the last period column of `table`. It reads the DOM, since a
 * role query skips the trend header that a phone hides in Figures.
 */
function lastPeriodHead(table: HTMLElement) {
	const headers = table.querySelectorAll("thead tr:last-child th");
	return headers[headers.length - 2] as HTMLElement;
}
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
 * The visibility of the Trend header, and of the first period of the income
 * statement, by its header and by its cell in the "Total revenue" row.
 */
function incomeColumnsShown(canvasElement: HTMLElement) {
	const name = incomeTable(canvasElement).getByRole("rowheader", {
		name: "Total revenue",
	});
	const headers = [
		...(name.closest("table")?.querySelectorAll("thead th") ?? []),
	];
	const trend = headers.find((cell) => cell.textContent === "Trend");
	const cell = name.closest("tr")?.querySelector("td");
	const period = headers[1]?.checkVisibility() ?? "missing";
	return {
		trend: trend === undefined ? "missing" : trend.checkVisibility(),
		period:
			period === (cell?.checkVisibility() ?? "missing") ? period : "mixed",
	};
}

/** The "Figures | Trends" switch of the income statement card. */
function incomeShowsSwitch(canvasElement: HTMLElement) {
	const region = incomeTable(canvasElement)
		.getByRole("rowheader", { name: "Total revenue" })
		.closest('[role="region"]') as HTMLElement;
	// A query by role skips the switch while it hides, so this reads its label.
	return region.querySelector('[aria-label="Columns shown"]') as HTMLElement;
}

/** The box of the switch of the income statement card named `name`. */
function incomeSwitchBox(canvasElement: HTMLElement, name: string): DOMRect {
	const region = incomeShowsSwitch(canvasElement).closest(
		'[role="region"]',
	) as HTMLElement;
	return (
		region.querySelector(`[aria-label="${name}"]`) as HTMLElement
	).getBoundingClientRect();
}

/**
 * Play test: Apple's quarterly income statement at 390 px. Each switch of
 * the toolbar fills a row of its own, with the same left and right edges.
 */
export const ToolbarRowsOnPhone: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const boxes = ["Period", "Periods shown", "Columns shown"].map((name) =>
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
 * Tells whether a tap 20 px above and 20 px below the centre of `item` lands
 * on it. Both points lie outside a 28 px item and inside a 44 px tap layer.
 */
function hitsAboveAndBelow(item: HTMLElement): boolean {
	item.scrollIntoView({ block: "center" });
	const box = item.getBoundingClientRect();
	const x = box.left + box.width / 2;
	const y = box.top + box.height / 2;
	return [y - 20, y + 20].every((pointY) =>
		item.contains(document.elementFromPoint(x, pointY)),
	);
}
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
 * Play test: Apple's income statement at 1280 px. The period switch, the span
 * chips, "Expand all", and "Download all periods (CSV)" share one line above
 * the table.
 */
export const ToolbarOneLineOnDesktop: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = incomeTable(canvasElement);
		const centers = [
			incomeSwitchBox(canvasElement, "Period"),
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
 * The periods that the spoken text of `trendCell` names, in order. A text that
 * a screen reader skips, under `display: none` or `aria-hidden`, names none.
 */
function spokenPeriods(trendCell: HTMLElement): string[] {
	const spoken = trendCell.querySelector("span");
	if (
		spoken === null ||
		!spoken.checkVisibility() ||
		spoken.closest('[aria-hidden="true"]') !== null
	) {
		return [];
	}
	return (spoken.textContent ?? "")
		.split(", ")
		.map((part) => part.split(" ")[0]);
}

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
export const TrendsFitOnPhone: Story = {
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Cash flow" }),
		);
		const card = within(
			within(canvasElement).getByRole("region", { name: "2.1 Cash Flow" }),
		);
		await userEvent.click(card.getByRole("button", { name: "Expand all" }));
		await userEvent.click(card.getByRole("button", { name: "Trends" }));
		const container = card
			.getByRole("table")
			.closest('[data-slot="table-container"]') as HTMLElement;

		const expectedResult = true;

		const result = container.scrollWidth <= container.clientWidth;

		await expect(result).toBe(expectedResult);
	},
};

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

/**
 * Play test: Apple's quarterly income statement at 1280 px. Card 2.2 draws
 * the eight quarters of the table, and its legend names "Derived quarter".
 */
export const ChartOfLatestQuarters: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = within(
			within(canvasElement).getByRole("region", {
				name: CHART_TITLES.income,
			}),
		);

		const expectedResult = {
			caption: "Q1 FY2025 to Q4 FY2026 · USD",
			legend: true,
		};

		const result = {
			caption: card.getByText(/· USD$/).textContent,
			legend: (await card.findAllByText("Derived quarter")).length > 0,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's cash flow at 1280 px. Choosing FY2025 in the select of
 * card 2.3 draws the bridge of that year, and card 2.4 states its ratio.
 */
export const BridgeOfChosenPeriod: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
		await userEvent.click(
			canvas.getByRole("combobox", { name: "Period of the bridge" }),
		);
		await userEvent.click(await page.findByRole("option", { name: "FY2025" }));
		const bridge = within(
			canvas.getByRole("table", { name: "2.3 Cash Bridge" }),
		);

		const expectedResult = { netIncome: "$112.0B", ratio: true };

		const result = await waitFor(() => ({
			netIncome: within(
				bridge
					.getByRole("rowheader", { name: "Net income" })
					.closest("tr") as HTMLElement,
			).getByRole("cell", { name: /\$/ }).textContent,
			ratio: canvas.queryByText(/· FY2025$/) !== null,
		}));

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 1280 px. Choosing FY2025 in the
 * select of card 2.3 draws the bridge of that year, which ends on its net
 * income, and card 2.4 draws one line per cost.
 */
export const IncomeBridgeOfChosenPeriod: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(
			canvas.getByRole("combobox", { name: "Period of the bridge" }),
		);
		await userEvent.click(await page.findByRole("option", { name: "FY2025" }));
		const bridge = within(
			canvas.getByRole("table", { name: "2.3 Revenue to Net Income" }),
		);
		const costs = canvas.getByRole("region", { name: "2.4 Cost Structure" });

		const expectedResult = {
			netIncome: "$112.0B",
			lines: ["Cost of revenue", "R&D", "SG&A and other"],
		};

		const result = await waitFor(() => ({
			netIncome: within(
				bridge
					.getByRole("rowheader", { name: "Net income" })
					.closest("tr") as HTMLElement,
			).getByRole("cell", { name: /\$/ }).textContent,
			lines: within(costs)
				.getAllByRole("listitem")
				.map((item) => item.textContent),
		}));

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 390 px in the dark theme. Each
 * amount of the bridge, such as `−$245.2B`, stays on one line.
 */
export const IncomeBridgeOnPhone: Story = {
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const bridge = within(canvasElement).getByRole("table", {
			name: "2.3 Revenue to Net Income",
		});
		const expectedResult: string[] = [];

		const result = within(bridge)
			.getAllByRole("cell")
			.filter((cell) => {
				const style = getComputedStyle(cell);
				const text =
					cell.getBoundingClientRect().height -
					Number.parseFloat(style.paddingTop) -
					Number.parseFloat(style.paddingBottom);
				return text / Number.parseFloat(style.lineHeight) > 1.5;
			})
			.map((cell) => cell.textContent ?? "");

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's cash flow at 1280 px. Pressing "Debt" in card 2.4 sets
 * free cash flow against the long-term debt and states the years that repay it.
 */
export const FreeCashFlowAgainstDebt: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
		await userEvent.click(canvas.getByRole("button", { name: "Debt" }));

		const expectedResult = { title: true, years: true };

		const result = {
			title:
				canvas.queryByRole("heading", {
					name: "2.4 Free Cash Flow vs Debt",
				}) !== null,
			years: canvas.queryByText("0.5 years") !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's quarterly cash flow at 390 px. Q4 FY2026 is a derived
 * quarter, so the bridge says why its bars are hatched.
 */
export const DerivedBridgeOnPhone: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));

		const expectedResult = true;

		const result =
			canvas.queryByText(/Q4 FY2026 is a derived quarter/) !== null;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * A story of the cash bridge of `file` in the fiscal year `year`, in `theme`
 * at `width`. Its play test opens the cash flow, picks the year in card 2.3,
 * and checks that the bridge draws the part `part`: the tint below zero, or
 * the break of a bar past the bound of the axis.
 */
function bridgeStory(
	file: CompanyFile,
	year: string,
	parts: readonly ("below-zero" | "step-start" | "break")[],
	theme: "light" | "dark",
	width: keyof typeof WIDTHS,
): Story {
	return {
		args: { file },
		globals: { ...WIDTHS[width], theme },
		play: async ({ canvasElement }) => {
			const canvas = within(canvasElement);
			const page = within(canvasElement.ownerDocument.body);
			await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
			await userEvent.click(
				canvas.getByRole("combobox", { name: "Period of the bridge" }),
			);
			await userEvent.click(await page.findByRole("option", { name: year }));

			const expectedResult = true;

			const result = await waitFor(() => {
				const bridge = canvas.getByRole("table", { name: "2.3 Cash Bridge" });
				const missing = parts.find(
					(part) => bridge.querySelector(`[data-part="${part}"]`) === null,
				);
				if (missing) throw new Error(`The bridge draws no ${missing}`);
				return true;
			});

			await expect(result).toBe(expectedResult);
		},
	};
}

/**
 * Play test: Meta's cash bridge of FY2025 at 1280 px. Its running total ends
 * below zero, so a faint tint covers the part of each row below zero, and each
 * step marks where it starts.
 */
export const BridgeBelowZero = bridgeStory(
	metaPlatforms,
	"FY2025",
	["below-zero", "step-start"],
	"light",
	"desktop",
);

/** Play test: Meta's cash bridge of FY2025 at 1280 px, in the dark theme. */
export const BridgeBelowZeroDark = bridgeStory(
	metaPlatforms,
	"FY2025",
	["below-zero", "step-start"],
	"dark",
	"desktop",
);

/** Play test: Meta's cash bridge of FY2025 at 390 px, in the light theme. */
export const BridgeBelowZeroOnPhone = bridgeStory(
	metaPlatforms,
	"FY2025",
	["below-zero", "step-start"],
	"light",
	"phone",
);

/** Play test: Meta's cash bridge of FY2025 at 390 px, in the dark theme. */
export const BridgeBelowZeroOnPhoneDark = bridgeStory(
	metaPlatforms,
	"FY2025",
	["below-zero", "step-start"],
	"dark",
	"phone",
);

/**
 * Play test: NVIDIA's cash bridge of FY2023 at 1280 px. Its other investing
 * passes twice the largest total, so the bars past that bound end in a break
 * and keep their full amounts beside them.
 */
export const BridgePastBound = bridgeStory(
	nvidia,
	"FY2023",
	["break"],
	"light",
	"desktop",
);

/** Play test: NVIDIA's cash bridge of FY2023 at 1280 px, in the dark theme. */
export const BridgePastBoundDark = bridgeStory(
	nvidia,
	"FY2023",
	["break"],
	"dark",
	"desktop",
);

/** Play test: NVIDIA's cash bridge of FY2023 at 390 px, in the light theme. */
export const BridgePastBoundOnPhone = bridgeStory(
	nvidia,
	"FY2023",
	["break"],
	"light",
	"phone",
);

/** Play test: NVIDIA's cash bridge of FY2023 at 390 px, in the dark theme. */
export const BridgePastBoundOnPhoneDark = bridgeStory(
	nvidia,
	"FY2023",
	["break"],
	"dark",
	"phone",
);

/** The table of card 2.1 in `canvasElement`. */
function statementTableOf(canvasElement: HTMLElement): HTMLElement {
	return within(canvasElement).getByRole("table", {
		name: "2.1 Income Statement",
	});
}

/**
 * Play test: Apple's income statement at 1280 px. Pressing the chevron of
 * gross profit opens the row, so the gross margin shows under it.
 */
export const RollUpTotal: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const table = within(statementTableOf(canvasElement));
		const chevron = table.getByRole("button", { name: "Expand Gross profit" });
		await userEvent.click(chevron);

		const expectedResult = { expanded: "true", margin: true };

		const result = {
			expanded: chevron.getAttribute("aria-expanded"),
			margin: table.queryByRole("rowheader", { name: "Gross margin" }) !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 390 px, in the dark theme.
 * "Expand all" opens every total, and the button then reads "Collapse all".
 */
export const ExpandAll: Story = {
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Expand all" }));
		const chevrons = within(statementTableOf(canvasElement)).getAllByRole(
			"button",
			{ expanded: true },
		);

		const expectedResult = { open: 4, label: true };

		const result = {
			open: chevrons.length,
			label: canvas.queryByRole("button", { name: "Collapse all" }) !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 1280 px. The 10Y chip shows ten
 * fiscal years, and the caption names them.
 */
export const SpanChips: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", { name: "10Y, 10 years" }),
		);
		const table = statementTableOf(canvasElement);

		const expectedResult = {
			periods: 10,
			caption: "FY2017 to FY2026 · USD billions",
		};

		const result = {
			periods: within(table).getAllByRole("columnheader").length - 2,
			caption: canvas
				.getByRole("region", { name: "2.1 Income Statement" })
				.querySelector('[data-slot="card-description"]')?.textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Microsoft's income statement by fiscal year at 1280 px. Its
 * latest quarter ends after FY2026, so the table opens with TTM, the sum of
 * the latest four quarters. The TTM header keeps the room of a closing
 * parenthesis, so it lines up with the digits below it.
 */
export const TrailingTwelveMonths: Story = {
	args: { file: microsoft },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const table = within(statementTableOf(canvasElement));
		const revenue = newestCell(
			table
				.getByRole("rowheader", { name: "Total revenue" })
				.closest("tr") as HTMLElement,
		);

		const expectedResult = {
			last: "TTMto Sep 2026",
			revenue: "346.4, derived",
			room: true,
		};

		// The last header is the trend, so TTM is the one before it.
		const ttm = table.getAllByRole("columnheader").at(-2) as HTMLElement;
		const result = {
			last: ttm.textContent,
			revenue,
			room: ttm.firstElementChild?.classList.contains("mr-[1ch]") ?? false,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** `block` with every line of `lines` missing in every period. */
function withoutLines(
	block: FinancialsBlock,
	lines: ReadonlySet<string>,
): FinancialsBlock {
	return {
		...block,
		line: (concept) =>
			lines.has(concept) ? block.periods.map(() => null) : block.line(concept),
	};
}

/** The lines that the balance sheet of card 2.1 reads. */
const BALANCE_LINES = new Set(
	STATEMENT_TREES.balance.flatMap(function reads(one): string[] {
		return [...one.reads, ...one.children.flatMap(reads)];
	}),
);

/** Apple's file without a line of the balance sheet. */
const appleWithoutBalance: CompanyFile = {
	...apple,
	financials: {
		annual: withoutLines(apple.financials.annual, BALANCE_LINES),
		quarterly: withoutLines(apple.financials.quarterly, BALANCE_LINES),
	},
};

/**
 * Play test: a file without the balance sheet lines of card 2.1 at 1280 px.
 * Card 2.1 says that the file holds none of its lines, and draws no table
 * and no span chips.
 */
export const EmptyStatement: Story = {
	args: { file: appleWithoutBalance },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", { name: "Balance sheet" }),
		);
		const card = within(
			canvas.getByRole("region", { name: "2.1 Balance Sheet" }),
		);

		const expectedResult = { message: true, table: false, chips: false };

		const result = {
			message:
				card.queryByText(
					"The company file holds none of the lines of this table.",
				) !== null,
			table: card.queryByRole("table") !== null,
			chips: card.queryByRole("group", { name: "Periods shown" }) !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 1280 px. Unticking operating income
 * and ticking gross profit renames card 2.2. With three rows ticked, a
 * fourth tick stays off, and its box reads as disabled.
 */
export const TickRows: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", { name: "Chart Operating income" }),
		);
		await userEvent.click(
			canvas.getByRole("button", { name: "Chart Gross profit" }),
		);
		const fourth = canvas.getByRole("button", {
			name: "Chart Cost of revenue",
		});
		await userEvent.click(fourth);

		const expectedResult = {
			title: true,
			fourth: { pressed: "false", disabled: "true" },
		};

		const result = {
			title:
				canvas.queryByRole("heading", {
					name: "2.2 Total revenue, Gross profit, Net income",
				}) !== null,
			fourth: {
				pressed: fourth.getAttribute("aria-pressed"),
				disabled: fourth.getAttribute("aria-disabled"),
			},
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's cash flow at 1280 px. Unticking the three cash flows and
 * ticking them again in reverse order gives the same title of card 2.2 and the
 * same color in each tick box. The colors follow the order of the table, so
 * operating cash flow takes `chart-1`.
 */
export const TickOrderKeepsColors: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
		const names = [
			"Operating cash flow",
			"Investing cash flow",
			"Financing cash flow",
		];
		const look = () => ({
			title: canvas.getByRole("heading", { name: /^2\.2 / }).textContent,
			colors: names.map((name) =>
				canvas
					.getByRole("button", { name: `Chart ${name}` })
					.querySelector("[style]")
					?.getAttribute("style"),
			),
		});
		const expectedResult = { ...look(), firstIsChart1: true };
		for (const name of names) {
			await userEvent.click(
				canvas.getByRole("button", { name: `Chart ${name}` }),
			);
		}
		for (const name of [...names].reverse()) {
			await userEvent.click(
				canvas.getByRole("button", { name: `Chart ${name}` }),
			);
		}

		const after = look();
		const result = {
			...after,
			firstIsChart1: after.colors[0]?.includes("--chart-1") ?? false,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The pressed period headers of card 2.1. */
function pinnedHeaders(root: HTMLElement): string[] {
	return Array.from(
		root.querySelectorAll('thead th button[aria-pressed="true"]'),
		(button) => button.textContent ?? "",
	);
}

/**
 * Play test: Apple's cash flow at 1280 px. The pointer on the depreciation
 * step of the cash bridge lights no row of card 2.1, since the table keeps
 * that row closed under operating cash flow. The pointer on the operating
 * cash flow step lights its row, which the table shows.
 */
export const CashBridgeLightsOnlyAShownRow: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
		const bridge = within(
			canvas.getByRole("table", { name: "2.3 Cash Bridge" }),
		);
		const table = canvas.getByRole("region", { name: /^2\.1 / });
		await userEvent.hover(
			bridge.getByRole("rowheader", { name: /^Depreciation/ }),
		);
		const closed = table.querySelectorAll("tr.bg-accent").length;
		await userEvent.hover(
			bridge.getByRole("rowheader", { name: /^Operating cash flow/ }),
		);
		const shown =
			within(table)
				.getByRole("rowheader", { name: /^Operating cash flow/ })
				.closest("tr")
				?.classList.contains("bg-accent") ?? false;

		const expectedResult = { closed: 0, shown: true };

		const result = { closed, shown };

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's cash flow at 1280 px. A click on the FY2025 header pins
 * it, and card 2.3 draws its bridge. ⌘ or Ctrl adds FY2024, card 2.2
 * states the change and the sum, and the bridge stays on FY2025, the newest
 * pinned period. Escape clears the pin.
 */
export const PinPeriodsByHeader: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
		await userEvent.click(canvas.getByRole("button", { name: /^FY2025/ }));
		const bridge = within(
			canvas.getByRole("table", { name: "2.3 Cash Bridge" }),
		);
		const netIncome = within(
			bridge
				.getByRole("rowheader", { name: "Net income" })
				.closest("tr") as HTMLElement,
		).getByRole("cell", { name: /\$/ }).textContent;
		fireEvent.click(canvas.getByRole("button", { name: /^FY2024/ }), {
			ctrlKey: true,
		});
		const both = pinnedHeaders(canvasElement);
		const newest = within(
			within(canvas.getByRole("table", { name: "2.3 Cash Bridge" }))
				.getByRole("rowheader", { name: "Net income" })
				.closest("tr") as HTMLElement,
		).getByRole("cell", { name: /\$/ }).textContent;
		const totals = canvas.queryByText("Pinned: FY2024, FY2025") !== null;
		await userEvent.keyboard("{Escape}");

		const expectedResult = {
			netIncome: "$112.0B",
			both: ["FY2024Sep 2024", "FY2025Sep 2025"],
			newest: "$112.0B",
			totals: true,
			cleared: [],
		};

		const result = {
			netIncome,
			both,
			newest,
			totals,
			cleared: pinnedHeaders(canvasElement),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's cash flow at 1280 px. A click on a bar of card 2.2 pins
 * its period, a Ctrl click on a bar of another period adds it, and Escape
 * clears the pin.
 */
export const PinPeriodsByBar: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
		const chart = canvas.getByRole("region", { name: CHART_TITLES.cashFlow });
		const clickBar = async (period: number, ctrlKey: boolean) => {
			const bar = await waitFor(() => {
				const found = chart.querySelector(
					`[data-period="${period}"][data-series="0"]`,
				);
				if (!found) throw new Error("No bar yet");
				return found;
			});
			pointerOnBar(bar, "pointerdown");
			const { left, top, width, height } = bar.getBoundingClientRect();
			fireEvent.click(bar, {
				clientX: left + width / 2,
				clientY: top + height / 2,
				ctrlKey,
			});
		};
		await clickBar(4, false);
		const one = pinnedHeaders(canvasElement).length;
		await clickBar(3, true);
		const two = pinnedHeaders(canvasElement).length;
		fireEvent.keyDown(chart, { key: "Escape" });

		const expectedResult = { one: 1, two: 2, cleared: 0 };

		const result = { one, two, cleared: pinnedHeaders(canvasElement).length };

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 1280 px. The pointer on the FY2025
 * header lights its column and fades the bars of the other periods in
 * card 2.2.
 */
export const LinkedHover: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const header = canvas.getByRole("button", { name: /^FY2025/ });
		await userEvent.hover(header);
		const chart = canvas.getByRole("region", { name: CHART_TITLES.income });

		const expectedResult = { lit: true, faded: true };

		const result = await waitFor(() => ({
			lit: header.closest("th")?.classList.contains("bg-accent") ?? false,
			faded: chart.querySelector('[data-period][opacity="0.4"]') !== null,
		}));

		await expect(result).toEqual(expectedResult);
	},
};

/** The cell of the row `name` in the column of `period`, in the card `region`. */
function statementCell(
	region: HTMLElement,
	name: string,
	period: RegExp,
): HTMLElement {
	const card = within(region);
	const header = card
		.getByRole("button", { name: period })
		.closest("th") as HTMLTableCellElement;
	const row = card.getByRole("rowheader", { name }).closest("tr");
	return row?.children[header.cellIndex] as HTMLElement;
}

/**
 * Play test: Apple's income statement and cash flow at 1280 px. Cost of
 * revenue in FY2025 reads above zero, as in the annual report. Other income
 * below zero stands in parentheses, a screen reader hears "minus", and the
 * cell leaves no room for a closing parenthesis, which the cost cell keeps.
 * Capital expenditures, an outflow, stand in parentheses.
 */
export const ReportStyleAmounts: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const incomeCard = canvas.getByRole("region", {
			name: "2.1 Income Statement",
		});
		const cost = statementCell(incomeCard, "Cost of revenue", /^FY2025/);
		const other = statementCell(incomeCard, "Other income", /^FY2025/);
		const income = {
			cost: cost.textContent,
			otherSeen: other.querySelector('[aria-hidden="true"]')?.textContent,
			otherHeard: other.querySelector(":scope > .sr-only")?.textContent,
			costRoom: cost.className.includes("after:w-[1ch]"),
			otherRoom: other.className.includes("after:w-[1ch]"),
		};
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
		await userEvent.click(
			canvas.getByRole("button", { name: "Expand Investing cash flow" }),
		);
		const capex = statementCell(
			canvas.getByRole("region", { name: "2.1 Cash Flow" }),
			"Capital expenditures",
			/^FY2025/,
		).querySelector('[aria-hidden="true"]')?.textContent;

		const expectedResult = {
			cost: "221.0",
			otherSeen: "(0.3)",
			otherHeard: "minus 0.3",
			costRoom: true,
			otherRoom: false,
			capex: true,
		};

		const result = { ...income, capex: /^\(\d+\.\d\)$/.test(capex ?? "") };

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 1280 px. The pointer on the newest
 * bar of the trend of total revenue lights the FY2026 column and fades the
 * other bars of the trend. A click on the bar pins FY2026 and draws the bar
 * in `primary`, and a Ctrl click on the bar before it adds FY2025.
 */
export const PinPeriodsByTrend: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const trend = incomeTable(canvasElement)
			.getByRole("rowheader", { name: "Total revenue" })
			.closest("tr")
			?.querySelector('[data-part="trend"]') as SVGElement;
		const bars = trend.querySelectorAll("g[data-period]");
		const newest = bars[bars.length - 1] as SVGGElement;
		await userEvent.hover(newest);
		const header = canvas.getByRole("button", { name: /^FY2026/ });
		const { lit, faded } = await waitFor(() => {
			const found = {
				lit: header.closest("th")?.classList.contains("bg-accent") ?? false,
				faded: trend.querySelectorAll('g[opacity="0.4"]').length,
			};
			if (!found.lit) throw new Error("Not lit yet");
			return found;
		});
		await userEvent.click(newest);
		const pinnedBar = newest
			.querySelector('[data-part="trend-bar"]')
			?.classList.contains("fill-primary");
		fireEvent.click(bars[bars.length - 2] as SVGGElement, { ctrlKey: true });

		const expectedResult = {
			lit: true,
			faded: bars.length - 1,
			pinnedBar: true,
			pinned: ["FY2025Sep 2025", "FY2026Sep 2026"],
		};

		const result = {
			lit,
			faded,
			pinnedBar,
			pinned: pinnedHeaders(canvasElement),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 1280 px, with the default span of
 * five years. A touch tap on the top of the FY2026 bar pins FY2026. A touch
 * tap on the empty top of the FY2025 slot adds FY2025, so the hit area
 * covers the full height. A mouse click on the FY2014 bar, outside the span,
 * keeps both pins, and the FY2014 slot has no hit area.
 */
export const PinPeriodsByTrendTouch: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const trend = incomeTable(canvasElement)
			.getByRole("rowheader", { name: "Total revenue" })
			.closest("tr")
			?.querySelector('[data-part="trend"]') as SVGElement;
		const bars = trend.querySelectorAll("g[data-period]");
		const tap = (target: Element | null) => {
			if (target === null) return;
			fireEvent.pointerDown(target, { pointerType: "touch" });
			fireEvent.click(target);
		};
		const topOf = (bar: Element | undefined) => {
			const box = bar
				?.querySelector('[data-part="trend-hit"]')
				?.getBoundingClientRect();
			return box === undefined
				? null
				: document.elementFromPoint(box.left + box.width / 2, box.top + 1);
		};
		tap(topOf(bars[bars.length - 1]));
		tap(topOf(bars[bars.length - 2]));
		const oldest = bars[0]?.querySelector('[data-part="trend-bar"]');
		if (oldest) await userEvent.click(oldest);

		const expectedResult = {
			pinned: ["FY2025Sep 2025", "FY2026Sep 2026"],
			oldestHit: false,
		};

		const result = {
			pinned: pinnedHeaders(canvasElement),
			oldestHit: bars[0]?.querySelector('[data-part="trend-hit"]') !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Apple's file with equity below zero in every period. */
const appleWithNegativeEquity: CompanyFile = {
	...apple,
	financials: {
		...apple.financials,
		annual: {
			...apple.financials.annual,
			line: (concept) =>
				concept === "Equity"
					? apple.financials.annual.periods.map(() => -5_000_000_000)
					: apple.financials.annual.line(concept),
		},
	},
};

/** Apple's file with current assets at 95% of the assets in each period. */
const appleWithCurrentAssets: CompanyFile = {
	...apple,
	financials: {
		...apple.financials,
		annual: {
			...apple.financials.annual,
			line: (concept) =>
				concept === "CurrentAssets"
					? apple.financials.annual
							.line("Assets")
							.map((value) => (value === null ? null : value * 0.95))
					: apple.financials.annual.line(concept),
		},
	},
};

/**
 * Play test: the file of `appleWithCurrentAssets` at 1280 px. The band ends
 * near the bottom of the columns, so its label sits above it, inside the
 * columns.
 */
export const BalanceColumnsLabelAbove: Story = {
	args: { file: appleWithCurrentAssets },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const column = card.querySelector('[data-part="column"]');
		const label = card.querySelector('[data-part="working-capital-label"]');

		const expectedResult = true;

		const columnBox = column?.getBoundingClientRect();
		const labelBox = label?.getBoundingClientRect();
		const bandBox = card
			.querySelector('[data-part="working-capital"]')
			?.getBoundingClientRect();
		const result =
			columnBox !== undefined &&
			labelBox !== undefined &&
			bandBox !== undefined &&
			labelBox.top >= columnBox.top &&
			labelBox.bottom <= bandBox.top;

		await expect(result).toBe(expectedResult);
	},
};

/** Apple's file with current assets at 95% and current liabilities at 8% of the assets. */
const appleWithWideBand: CompanyFile = {
	...apple,
	financials: {
		...apple.financials,
		annual: {
			...apple.financials.annual,
			line: (concept) => {
				const share = { CurrentAssets: 0.95, CurrentLiabilities: 0.08 }[
					concept
				];
				return share === undefined
					? apple.financials.annual.line(concept)
					: apple.financials.annual
							.line("Assets")
							.map((value) => (value === null ? null : value * share));
			},
		},
	},
};

/**
 * Play test: the file of `appleWithWideBand` at 1280 px. The band spans most
 * of the columns, so neither end has room for its label, and the label sits
 * inside the band.
 */
export const BalanceColumnsLabelInside: Story = {
	args: { file: appleWithWideBand },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const bandBox = card
			.querySelector('[data-part="working-capital"]')
			?.getBoundingClientRect();
		const labelBox = card
			.querySelector('[data-part="working-capital-label"]')
			?.getBoundingClientRect();

		const expectedResult = true;

		const result =
			bandBox !== undefined &&
			labelBox !== undefined &&
			labelBox.top >= bandBox.top &&
			labelBox.bottom <= bandBox.bottom;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: a file with equity below zero at 1280 px. Card 2.3 draws what
 * the company owes with its equity as bars side by side, and says why.
 */
export const NegativeEquity: Story = {
	args: { file: appleWithNegativeEquity },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", { name: "Balance sheet" }),
		);
		const card = canvas.getByRole("region", {
			name: "2.3 What It Owns and Owes",
		});
		const owes = within(card).getByRole("table", {
			name: "What it owes, and the equity",
		});

		const expectedResult = { reason: true, stacks: 1, sideBySide: true };

		const result = {
			reason:
				within(card).queryByText(
					"Shareholders’ equity is below zero, so the parts draw side by side.",
				) !== null,
			stacks: card.querySelectorAll('[data-part="stack"]').length,
			sideBySide: eachRowDrawsItsBar(owes),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Whether each row of a table draws its bar side by side. */
function eachRowDrawsItsBar(table: HTMLElement): boolean {
	return (
		table.querySelectorAll('[data-part="side-by-side"]').length ===
		within(table).getAllByRole("row").length
	);
}

/**
 * Reads the table of what the company owes: whether each row draws its bar
 * side by side, and the labels that wrap past two lines.
 */
async function owesLayout(
	canvasElement: HTMLElement,
): Promise<{ bars: boolean; pastTwoLines: string[] }> {
	const canvas = within(canvasElement);
	await userEvent.click(canvas.getByRole("button", { name: "Balance sheet" }));
	const owes = canvas.getByRole("table", {
		name: "What it owes, and the equity",
	});
	const lines = (header: HTMLElement) => {
		const style = getComputedStyle(header);
		const text =
			header.getBoundingClientRect().height -
			Number.parseFloat(style.paddingTop) -
			Number.parseFloat(style.paddingBottom);
		return Math.round(text / Number.parseFloat(style.lineHeight));
	};
	return {
		bars: eachRowDrawsItsBar(owes),
		pastTwoLines: within(owes)
			.getAllByRole("rowheader")
			.filter((header) => lines(header) > 2)
			.map((header) => header.textContent ?? ""),
	};
}

/**
 * Play test: the file of `NegativeEquity` at 390 px in the dark theme. Each
 * part draws its bar side by side, and no label wraps past two lines.
 */
export const NegativeEquityOnPhone: Story = {
	args: { file: appleWithNegativeEquity },
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const expectedResult = { bars: true, pastTwoLines: [] };

		const result = await owesLayout(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: the file of `NegativeEquity` at a tablet width, where cards 2.3
 * and 2.4 share a row. Each part draws its bar side by side, and no label
 * wraps past two lines.
 */
export const NegativeEquityOnTablet: Story = {
	args: { file: appleWithNegativeEquity },
	globals: { viewport: { value: "tablet", isRotated: false }, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = { bars: true, pastTwoLines: [] };

		const result = await owesLayout(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. A click on the FY2024 header
 * moves cards 2.3 and 2.4 to FY2024, and the pointer on the equity of card
 * 2.3 lights its row in the table.
 */
export const BalanceOfPinnedPeriod: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", { name: "Balance sheet" }),
		);
		await userEvent.click(canvas.getByRole("button", { name: /^FY2024/ }));
		const owns = within(
			canvas.getByRole("region", { name: "2.3 What It Owns and Owes" }),
		);
		await userEvent.hover(
			owns.getByRole("rowheader", { name: "Shareholders’ equity" }),
		);
		const tableRow = within(
			canvas.getByRole("region", { name: "2.1 Balance Sheet" }),
		)
			.getByRole("rowheader", { name: "Shareholders’ equity" })
			.closest("tr");

		const expectedResult = { header: true, caption: true, lit: true };

		const result = {
			header: owns.queryByText("FY2024") !== null,
			caption:
				canvas.queryByText("FY2024 against a year before · USD") !== null,
			lit: tableRow?.classList.contains("bg-accent") ?? false,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Opens the balance sheet and returns card 2.3. */
async function openOwnsAndOwes(canvasElement: HTMLElement) {
	const canvas = within(canvasElement);
	await userEvent.click(canvas.getByRole("button", { name: "Balance sheet" }));
	return canvas.getByRole("region", { name: "2.3 What It Owns and Owes" });
}

/**
 * Play test: Apple's balance sheet at 1280 px. Card 2.3 draws the assets and
 * the liabilities and equity as two columns on one scale. A striped band
 * spans the current assets and the current liabilities, and its label names
 * the working capital alone. The working capital chip comes first and is on.
 * The right column reads "Liabilities and Equity".
 */
export const BalanceColumns: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);

		const expectedResult = {
			columns: 2,
			band: true,
			chip: true,
			note: false,
			heading: true,
		};

		const result = {
			columns: card.querySelectorAll('[data-part="column"]').length,
			band: card.querySelector('[data-part="working-capital"]') !== null,
			chip:
				within(card)
					.getByRole("button", { name: /^Working capital/ })
					.getAttribute("aria-pressed") === "true",
			note: within(card).queryByText(/× current$/) !== null,
			heading: within(card).queryByText("Liabilities and Equity") !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. The pointer on the current
 * liabilities of card 2.3 fades every other part and lights the row of the
 * current liabilities in card 2.1.
 */
export const BalanceColumnsLightAPart: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const blocks = [
			...card.querySelectorAll<HTMLElement>('[data-part="block"]'),
		];
		const current = blocks.find(
			(block) => block.dataset.key === "currentLiabilities",
		);
		if (current === undefined)
			throw new Error("No block of current liabilities");
		await userEvent.hover(current);
		const row = within(
			within(canvasElement).getByRole("region", { name: "2.1 Balance Sheet" }),
		)
			.getByRole("rowheader", { name: "Current liabilities" })
			.closest("tr");

		const expectedResult = { faded: blocks.length - 1, kept: true, lit: true };

		const result = {
			faded: blocks.filter((block) => block.classList.contains("opacity-40"))
				.length,
			kept: !current.classList.contains("opacity-40"),
			lit: row?.classList.contains("bg-accent") ?? false,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px in dark. The pointer on the
 * non-current liabilities of card 2.3 turns the current liabilities gray,
 * so the stronger tint of the faded part does not read as the tint of the
 * lit one.
 */
export const BalanceColumnsLightANonCurrentPart: Story = {
	globals: { ...WIDTHS.desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const block = (key: string) => blockOf(card, key);
		await userEvent.hover(block("nonCurrentLiabilities"));

		const expectedResult = { faded: true, lit: false };

		const result = {
			faded: block("currentLiabilities").classList.contains("grayscale"),
			lit: block("nonCurrentLiabilities").classList.contains("grayscale"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. A press on the current ratio
 * chip names the current ratio in the band, and a press on the working
 * capital chip names the working capital again and turns the ratio off.
 */
export const BalanceColumnsWorkingCapitalChip: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const chips = within(card);
		await userEvent.click(
			chips.getByRole("button", { name: /^Current ratio/ }),
		);
		const label = () =>
			card.querySelector('[data-part="working-capital-label"] span')
				?.textContent;
		const ratioLabel = label();
		await userEvent.click(
			chips.getByRole("button", { name: /^Working capital/ }),
		);

		const expectedResult = {
			ratioLabel: "Current ratio",
			capitalLabel: "Working capital",
			ratioOff: "false",
		};

		const result = {
			ratioLabel,
			capitalLabel: label(),
			ratioOff: chips
				.getByRole("button", { name: /^Current ratio/ })
				.getAttribute("aria-pressed"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. Enter on the × of the only
 * chip of card 2.3 folds the part back and keeps focus inside the card.
 */
export const BalanceColumnsChipKeepsFocus: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await clickBlock(card, "current");
		within(card)
			.getByRole("button", { name: "Fold Current assets back" })
			.focus();

		const expectedResult = true;

		await userEvent.keyboard("{Enter}");
		const result = card.contains(document.activeElement);

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. A press on "Quick ratio"
 * opens the current assets, and the × of their chip folds them back. A press
 * on the working capital chip then turns the quick ratio off for good, so it
 * stays off when the current assets open again.
 */
export const BalanceColumnsWorkingCapitalAfterFold: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const chips = within(card);
		await userEvent.click(chips.getByRole("button", { name: /^Quick ratio/ }));
		await userEvent.click(
			chips.getByRole("button", { name: "Fold Current assets back" }),
		);
		await userEvent.click(
			chips.getByRole("button", { name: /^Working capital/ }),
		);
		await clickBlock(card, "current");

		const expectedResult = { open: true, quick: "false", capital: "true" };

		const result = {
			open:
				chips.queryByRole("button", { name: "Fold Current assets back" }) !==
				null,
			quick: chips
				.getByRole("button", { name: /^Quick ratio/ })
				.getAttribute("aria-pressed"),
			capital: chips
				.getByRole("button", { name: /^Working capital/ })
				.getAttribute("aria-pressed"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Returns the keys of the blocks of card 2.3, top to bottom and left to right. */
function blockKeys(card: HTMLElement): string[] {
	return [...card.querySelectorAll<HTMLElement>('[data-part="block"]')].map(
		(block) => block.dataset.key ?? "",
	);
}

/** Returns the block of `key` on card 2.3, or throws when it is missing. */
function blockOf(card: HTMLElement, key: string): HTMLElement {
	const block = card.querySelector<HTMLElement>(
		`[data-part="block"][data-key="${key}"]`,
	);
	if (block === null) throw new Error(`No block of ${key}`);
	return block;
}

/** Clicks the block of card 2.3 whose key is `key`. */
async function clickBlock(card: HTMLElement, key: string) {
	await userEvent.click(blockOf(card, key));
}

/**
 * Play test: Apple's balance sheet at 1280 px. A click on the current assets
 * of card 2.3 puts their parts in their place, starting with the cash, and
 * shows a chip that folds them back.
 */
export const BalanceColumnsOpenAPart: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await clickBlock(card, "current");

		const expectedResult = {
			first: "CashAndEquivalents",
			whole: false,
			chip: true,
		};

		const keys = blockKeys(card);
		const result = {
			first: keys[0],
			whole: keys.includes("current"),
			chip:
				within(card).queryByRole("button", {
					name: "Fold Current assets back",
				}) !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. Right after a click opens the
 * current assets, with the pointer still, no part draws faded.
 */
export const BalanceColumnsOpenFadesNothing: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await clickBlock(card, "current");

		const expectedResult = 0;

		const result = card.querySelectorAll(
			'[data-part="block"].opacity-40',
		).length;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. With the current assets open,
 * the pointer on the cash lights the row of the current assets in card 2.1,
 * since the cash row is closed there.
 */
export const BalanceColumnsLightAChild: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await clickBlock(card, "current");
		await userEvent.hover(blockOf(card, "CashAndEquivalents"));
		const row = within(
			within(canvasElement).getByRole("region", { name: "2.1 Balance Sheet" }),
		)
			.getByRole("rowheader", { name: /^Current assets/ })
			.closest("tr");

		const expectedResult = true;

		const result = row?.classList.contains("bg-accent") ?? false;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. With the current assets open,
 * a click on the cash folds them back into one part.
 */
export const BalanceColumnsFoldBackWithAChild: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await clickBlock(card, "current");
		await clickBlock(card, "CashAndEquivalents");

		const expectedResult = "current";

		const result = blockKeys(card)[0];

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. With the current assets open,
 * the × of their chip folds them back and the chip goes.
 */
export const BalanceColumnsFoldBackWithTheChip: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await clickBlock(card, "current");
		await userEvent.click(
			within(card).getByRole("button", { name: "Fold Current assets back" }),
		);

		const expectedResult = { first: "current", chips: 0 };

		const result = {
			first: blockKeys(card)[0],
			chips: within(card).queryAllByRole("button", { name: /^Fold / }).length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. Enter on the row of the
 * current liabilities in the table of card 2.3 opens them. The button reads
 * as expanded, and the accounts payable show as a row under it.
 */
export const BalanceColumnsOpenFromTheKeyboard: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const button = within(card).getByRole("button", {
			name: "Current liabilities",
		});
		button.focus();
		await userEvent.keyboard("{Enter}");

		const expectedResult = { expanded: "true", child: true };

		const result = {
			expanded: button.getAttribute("aria-expanded"),
			child:
				within(card).queryByRole("rowheader", { name: "Accounts payable" }) !==
				null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 390 px in the dark theme. The two
 * columns and the band between them fit the width of the card.
 */
export const BalanceColumnsOnPhoneDark: Story = {
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const columns = [
			...card.querySelectorAll<HTMLElement>('[data-part="column"]'),
		];

		const expectedResult = { columns: 2, fit: true };

		const result = {
			columns: columns.length,
			fit: columns.every(
				(column) =>
					column.getBoundingClientRect().right <=
					card.getBoundingClientRect().right + 1,
			),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Presses the "Current ratio" chip of card 2.3. */
async function pressCurrentRatio(card: HTMLElement) {
	await userEvent.click(
		within(card).getByRole("button", { name: /^Current ratio/ }),
	);
}

/** Returns the keys of the blocks of card 2.3 that draw in full color. */
function keptKeys(card: HTMLElement): string[] {
	return [...card.querySelectorAll<HTMLElement>('[data-part="block"]')]
		.filter((block) => !block.classList.contains("opacity-40"))
		.map((block) => block.dataset.key ?? "");
}

/**
 * Play test: Apple's balance sheet at 1280 px. The "Current ratio" chip of
 * card 2.3 keeps the current assets and the current liabilities in full
 * color, fades the other parts, and names the ratio between the columns.
 */
export const BalanceColumnsCurrentRatio: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await pressCurrentRatio(card);
		const label = card.querySelector('[data-part="working-capital-label"]');

		const expectedResult = {
			kept: ["current", "currentLiabilities"],
			label: true,
		};

		const result = {
			kept: keptKeys(card),
			label: label?.textContent?.startsWith("Current ratio") ?? false,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. With the current ratio on, a
 * click opens the current assets, and their parts keep full color, since
 * they all count above the line.
 */
export const BalanceColumnsCurrentRatioOpenPart: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await pressCurrentRatio(card);
		await clickBlock(card, "current");

		const expectedResult = true;

		const kept = keptKeys(card);
		const result =
			kept.includes("CashAndEquivalents") &&
			kept.includes("currentLiabilities") &&
			!kept.includes("equity");

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. With the current ratio on, the
 * "?" next to its formula opens the sentence on what the ratio tells.
 */
export const BalanceColumnsCurrentRatioExplains: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await pressCurrentRatio(card);
		await userEvent.click(
			within(card).getByRole("button", {
				name: "What the current ratio tells",
			}),
		);

		const expectedResult = true;

		const result = within(card)
			.getByText(/^The current ratio states/)
			.checkVisibility();

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet on a 390 px phone in the dark theme. The
 * "Current ratio" chip of card 2.3 keeps the current parts in full color and
 * fades the others.
 */
export const BalanceColumnsCurrentRatioOnPhoneDark: Story = {
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: BalanceColumnsCurrentRatio.play,
};

/** Apple's file with no current liabilities in FY2024. */
const appleWithoutCurrentLiabilitiesIn2024: CompanyFile = {
	...apple,
	financials: {
		...apple.financials,
		annual: {
			...apple.financials.annual,
			line: (concept) => {
				const values = apple.financials.annual.line(concept);
				return concept === "CurrentLiabilities"
					? apple.financials.annual.periods.map(({ label }, index) =>
							label === "FY2024" ? null : (values[index] ?? null),
						)
					: values;
			},
		},
	},
};

/**
 * Play test: the file of `appleWithoutCurrentLiabilitiesIn2024` at 1280 px.
 * With the current ratio on, a pin of FY2024, which has no current ratio,
 * hides the chip and fades no part, so no ratio stays on that nothing can
 * turn off.
 */
export const BalanceColumnsCurrentRatioPinWithoutRatio: Story = {
	args: { file: appleWithoutCurrentLiabilitiesIn2024 },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await pressCurrentRatio(card);
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: /^FY2024/ }),
		);

		const blocks = [
			...card.querySelectorAll<HTMLElement>('[data-part="block"]'),
		];

		const expectedResult = { chip: false, drawn: true, faded: 0 };

		const result = {
			chip:
				within(card).queryByRole("button", { name: /^Current ratio/ }) !== null,
			drawn: blocks.length > 0,
			faded: blocks.filter((block) => block.classList.contains("opacity-40"))
				.length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Returns the keys of the blocks of card 2.3 that draw hatched. */
function hatchedKeys(card: HTMLElement): string[] {
	return [...card.querySelectorAll<HTMLElement>('[data-part="block"]')]
		.filter((block) => block.classList.contains("bg-hatch"))
		.map((block) => block.dataset.key ?? "");
}

/**
 * Play test: Apple's balance sheet at 1280 px. With the current assets
 * folded, the "Quick ratio" chip is locked, and a line under the chips says
 * that it opens the current assets.
 */
export const BalanceColumnsQuickRatioLocked: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		const chip = within(card).getByRole("button", { name: /^Quick ratio/ });

		const expectedResult = { state: "locked", hint: true };

		const result = {
			state: chip.dataset.state,
			hint:
				within(card).queryByText(
					"A press on Quick ratio or Cash ratio opens the current assets.",
				) !== null,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. A press on the locked "Quick
 * ratio" chip opens the current assets, keeps the cash, the investments, the
 * receivables, and the current liabilities in full color, and hatches the
 * rows that the ratio leaves out.
 */
export const BalanceColumnsQuickRatio: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await userEvent.click(
			within(card).getByRole("button", { name: /^Quick ratio/ }),
		);
		const label = card.querySelector('[data-part="working-capital-label"]');

		const expectedResult = {
			hatched: ["Inventory", "otherCurrentAssets"],
			kept: [
				"CashAndEquivalents",
				"ShortTermInvestments",
				"AccountsReceivable",
				"Inventory",
				"otherCurrentAssets",
				"currentLiabilities",
			],
			label: true,
		};

		const result = {
			hatched: hatchedKeys(card),
			kept: keptKeys(card),
			label: label?.textContent?.startsWith("Quick ratio") ?? false,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px in dark. With the current ratio
 * on, the parts outside the ratio draw gray, and the parts of the ratio keep
 * their hue.
 */
export const BalanceColumnsCurrentRatioGray: Story = {
	globals: { ...WIDTHS.desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await userEvent.click(
			within(card).getByRole("button", { name: /^Current ratio/ }),
		);
		await Promise.all(
			card.getAnimations({ subtree: true }).map(({ finished }) => finished),
		);
		const gray = (key: string) =>
			getComputedStyle(blockOf(card, key)).filter.includes("grayscale(1)");

		const expectedResult = { equity: true, current: false };

		const result = { equity: gray("equity"), current: gray("current") };

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet on a 390 px phone in the dark theme. The
 * "Cash ratio" chip opens the current assets and hatches the receivables
 * with the other rows that it leaves out.
 */
export const BalanceColumnsCashRatioOnPhoneDark: Story = {
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await userEvent.click(
			within(card).getByRole("button", { name: /^Cash ratio/ }),
		);

		const expectedResult = [
			"AccountsReceivable",
			"Inventory",
			"otherCurrentAssets",
		];

		const result = hatchedKeys(card);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. With the quick ratio on, the
 * × of the "Current assets" chip folds them back, which locks the chip again
 * and turns the ratio off.
 */
export const BalanceColumnsQuickRatioFoldBack: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await userEvent.click(
			within(card).getByRole("button", { name: /^Quick ratio/ }),
		);
		await userEvent.click(
			within(card).getByRole("button", { name: "Fold Current assets back" }),
		);

		const expectedResult = { state: "locked", faded: 0 };

		const result = {
			state: within(card).getByRole("button", { name: /^Quick ratio/ }).dataset
				.state,
			faded: card.querySelectorAll('[data-part="block"].opacity-40').length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet at 1280 px. The "Liabilities to equity" chip of
 * card 2.3 keeps the liabilities and the equity in full color, fades the
 * assets, and names the ratio between the columns.
 */
export const BalanceColumnsLiabilitiesToEquity: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);
		await userEvent.click(
			within(card).getByRole("button", { name: /^Liabilities to equity/ }),
		);
		const label = card.querySelector('[data-part="working-capital-label"]');

		const expectedResult = {
			kept: ["currentLiabilities", "nonCurrentLiabilities", "equity"],
			label: true,
		};

		const result = {
			kept: keptKeys(card),
			label: label?.textContent?.startsWith("Liabilities to equity") ?? false,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's balance sheet on a 390 px phone in the dark theme. The
 * "Liabilities to equity" chip keeps the liabilities and the equity in full color
 * and fades the assets.
 */
export const BalanceColumnsLiabilitiesToEquityOnPhoneDark: Story = {
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: BalanceColumnsLiabilitiesToEquity.play,
};

/** Apple's file with current liabilities at 99.5% of the current assets. */
const appleWithEvenCurrentParts: CompanyFile = {
	...apple,
	financials: {
		...apple.financials,
		annual: {
			...apple.financials.annual,
			line: (concept) => {
				const share = { CurrentAssets: 0.4, CurrentLiabilities: 0.398 }[
					concept
				];
				return share === undefined
					? apple.financials.annual.line(concept)
					: apple.financials.annual
							.line("Assets")
							.map((value) => (value === null ? null : value * share));
			},
		},
	},
};

/**
 * Play test: the file of `appleWithEvenCurrentParts` at 1280 px. The current
 * parts of card 2.3 end almost level, so the working capital band draws as
 * one rule of 1 px, not as two rules pressed together.
 */
export const BalanceColumnsThinBand: Story = {
	args: { file: appleWithEvenCurrentParts },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const card = await openOwnsAndOwes(canvasElement);

		const expectedResult = 1;

		const result = Math.round(
			card
				.querySelector('[data-part="working-capital"]')
				?.getBoundingClientRect().height ?? 0,
		);

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: Apple's quarterly cash flow at 390 px with 3Y. A tap on the
 * oldest quarter of the table pins a quarter that the select of the bridge
 * does not list. The pin lands, and the select keeps the latest quarter.
 */
export const PinOutsideTheWindowOnPhone: Story = {
	args: { period: "quarterly" },
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
		await userEvent.click(
			canvas.getByRole("button", { name: "3Y, 12 quarters" }),
		);
		const headers = within(
			canvas.getByRole("region", { name: "2.1 Cash Flow" }),
		).getAllByRole("button", { pressed: false, name: /^Q\d FY/ });
		const latest = headers.at(-1)?.firstChild?.textContent;
		const oldest = headers[0] as HTMLElement;
		await userEvent.click(oldest);
		const trigger = canvas.getByRole("combobox", {
			name: "Period of the bridge",
		});

		const expectedResult = { pinned: "true", label: latest };

		const result = {
			pinned: oldest.getAttribute("aria-pressed"),
			label: /^Q\d FY\d{4}/.exec(trigger.textContent ?? "")?.[0],
		};

		await expect(result).toEqual(expectedResult);
	},
};
