import type { Meta } from "@storybook/react-vite";
import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";

import { pointerAtMiddle } from "../../../test/pointerAtMiddle";
import { savedImage } from "../../../test/savedImage";
import {
	CHART_TITLES,
	FINANCIALS_PANEL_META,
	type Story,
	WIDTHS,
	appleWithoutBalance,
	bridgeStory,
	incomeTable,
	metaPlatforms,
	microsoft,
	newestCell,
	nvidia,
	pinnedHeaders,
	statementCell,
	statementTableOf,
} from "../../../test/financialsPanelStories";
import { FinancialsPanel } from "./FinancialsPanel";

/**
 * The charts of the Financials panel on the gold company file of Apple: card
 * 2.2, the bridges, the rows that tick, and the periods that a reader pins.
 */
const meta: Meta<typeof FinancialsPanel> = {
	...FINANCIALS_PANEL_META,
	title: "Pages/CompanyPage/FinancialsPanel/Charts",
	component: FinancialsPanel,
	tags: ["autodocs"],
};

export default meta;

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
 * Play test: Apple's cash flow at 1280 px. A click on a row of card 2.3 opens
 * the filed facts of that row in the period of the bridge. The "Facts" button
 * opens the first row.
 */
export const BridgeRowOpensFacts: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
		await userEvent.click(canvas.getByRole("button", { name: /^FY2025/ }));
		const card = within(canvas.getByRole("region", { name: /^2\.3 / }));
		const titleOfView = async () =>
			within(await page.findByRole("dialog")).getByRole("heading", {
				level: 2,
			}).textContent;

		const expectedResult = {
			row: "All other financing, FY2025",
			button: "Net income, FY2025",
		};

		await userEvent.click(
			card.getByRole("rowheader", { name: "All other financing" }),
		);
		const row = await titleOfView();
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(page.queryByRole("dialog")).toBeNull());
		await userEvent.click(card.getByRole("button", { name: "Facts" }));
		const result = { row, button: await titleOfView() };

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: Apple's cash flow at 390 px. Each row and each control of card 2.3 is at least 44 px tall. */
export const BridgeTapTargetsOnPhone: Story = {
	globals: { ...WIDTHS.phone, theme: "dark" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
		const card = within(canvas.getByRole("region", { name: /^2\.3 / }));
		const targets = [
			card.getByRole("combobox", { name: "Period of the bridge" }),
			card.getByRole("button", { name: "Facts" }),
			...card
				.getAllByRole("rowheader")
				.filter((header) => header.getAttribute("scope") === "row")
				.map((header) => header.closest("tr") as HTMLElement),
		];

		const expectedResult: string[] = [];

		const result = targets
			.filter((target) => target.getBoundingClientRect().height < 44)
			.map((target) => target.textContent ?? "");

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
				// The row is taller than its text, so a finger can tap it.
				const text = document.createRange();
				text.selectNodeContents(cell);
				const { lineHeight } = getComputedStyle(cell);
				return (
					text.getBoundingClientRect().height / Number.parseFloat(lineHeight) >
					1.5
				);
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
 * Play test: the "Facts" button of card 2.4 opens the free cash flow of the
 * pinned period. After a press on "Net of SBC", the select of the view offers
 * the lines of that comparison.
 */
export const FreeCashFlowOpensFacts: Story = {
	globals: { ...WIDTHS.desktop, theme: "dark" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
		await userEvent.click(canvas.getByRole("button", { name: /^FY2025/ }));
		await userEvent.click(canvas.getByRole("button", { name: "Net of SBC" }));
		const card = within(canvas.getByRole("region", { name: /^2\.4 / }));

		const expectedResult = {
			title: "Free cash flow, FY2025",
			lines: [
				"Free cash flow",
				"Free cash flow minus share-based compensation",
			],
		};

		await userEvent.click(card.getByRole("button", { name: "Facts" }));
		const view = within(await page.findByRole("dialog"));
		const title = view.getByRole("heading", { level: 2 }).textContent;
		await userEvent.click(view.getByRole("combobox", { name: "Figure" }));
		const options = await page.findAllByRole("option");
		const result = {
			title,
			lines: options.map(({ textContent }) => textContent),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's income statement at 390 px. A tap on "SG&A and other" of the
 * income bridge opens its filed facts.
 */
export const IncomeBridgeRowOpensFacts: Story = {
	globals: { ...WIDTHS.phone, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);
		const card = within(canvas.getByRole("region", { name: /^2\.3 / }));

		const expectedResult = "SG&A and other, FY2026";

		await userEvent.click(
			card.getByRole("rowheader", { name: "SG&A and other" }),
		);
		const view = within(await page.findByRole("dialog"));
		const result = view.getByRole("heading", { level: 2 }).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: NVIDIA has no free cash flow in Q1 FY2023, because its file lacks the
 * capital expenditures. So the "Facts" button of card 2.4 opens the net income of
 * that quarter, and not the free cash flow of a later one.
 */
export const FactsOfAPeriodWithoutFreeCashFlow: Story = {
	args: { file: nvidia, period: "quarterly" },
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
		await userEvent.click(
			canvas.getByRole("combobox", { name: "Period of the bridge" }),
		);
		await userEvent.click(
			await page.findByRole("option", { name: "Q1 FY2023" }),
		);
		const card = within(canvas.getByRole("region", { name: /^2\.4 / }));

		const expectedResult = "Net income, Q1 FY2023";

		await userEvent.click(card.getByRole("button", { name: "Facts" }));
		const view = within(await page.findByRole("dialog"));
		const result = view.getByRole("heading", { level: 2 }).textContent;

		await expect(result).toBe(expectedResult);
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

/**
 * Play test: a file without the balance sheet lines of card 2.1 at 1280 px.
 * Card 2.1 says that the file holds none of its lines, and draws no table,
 * no span chips, and no "Facts" button.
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

		const expectedResult = {
			message: true,
			table: false,
			chips: false,
			facts: false,
		};

		const result = {
			message:
				card.queryByText(
					"The company file holds none of the lines of this table.",
				) !== null,
			table: card.queryByRole("table") !== null,
			chips: card.queryByRole("group", { name: "Periods shown" }) !== null,
			facts: card.queryByRole("button", { name: "Facts" }) !== null,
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

/**
 * Play test: Apple's cash flow at 1280 px. Unticking the three cash flows and
 * ticking them again in reverse order keeps the bars of card 2.2 in the order
 * of the table: `chart-1`, `chart-2`, `chart-3` from left to right.
 */
export const TickOrderKeepsBarOrder: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Cash flow" }));
		const names = [
			"Operating cash flow",
			"Investing cash flow",
			"Financing cash flow",
		];
		for (const name of [...names, ...[...names].reverse()]) {
			await userEvent.click(
				canvas.getByRole("button", { name: `Chart ${name}` }),
			);
		}
		const chart = canvas.getByRole("region", { name: /^2\.2 / });
		const expectedResult = [
			"var(--chart-1)",
			"var(--chart-2)",
			"var(--chart-3)",
		];

		const result = await waitFor(() => {
			const bars = [...chart.querySelectorAll('[data-period="0"]')];
			if (bars.length < names.length) {
				throw new Error("Not every bar has drawn yet");
			}
			return bars
				.sort(
					(a, b) =>
						a.getBoundingClientRect().left - b.getBoundingClientRect().left,
				)
				.map((bar) => bar.getAttribute("fill"));
		});

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: Apple's cash flow at 1280 px. The pointer on the capital
 * expenditures step of the cash bridge lights no row of card 2.1, since the
 * table keeps that row closed under investing cash flow. The pointer on the operating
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
			bridge.getByRole("rowheader", { name: /^Capital expenditures/ }),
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
			pointerAtMiddle(bar, "pointerdown");
			pointerAtMiddle(bar, "click", { ctrlKey });
		};
		await clickBar(4, false);
		const one = pinnedHeaders(canvasElement).length;
		await clickBar(3, true);
		const two = pinnedHeaders(canvasElement).length;
		// The pin uses the key, so nothing else on the page reacts to it.
		const claimed = !fireEvent.keyDown(chart, { key: "Escape" });

		const expectedResult = { one: 1, two: 2, cleared: 0, claimed: true };

		const result = {
			one,
			two,
			cleared: pinnedHeaders(canvasElement).length,
			claimed,
		};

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

/** Play test: the title of the saved image of card 2.2 names the ticked rows, and the picture leaves out the pinned periods. */
export const SavedImageOfTickedRows: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		const expectedResult = {
			title: "Total revenue, Operating income, Net income",
			hasPins: false,
			hasBand: false,
		};

		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: /^FY2025/ }));
		fireEvent.click(canvas.getByRole("button", { name: /^FY2024/ }), {
			ctrlKey: true,
		});
		await canvas.findByRole("region", { name: "Pinned periods" });
		const { title, text, hasBand } = await savedImage(canvasElement, /^2\.2/);
		const result = {
			title: title?.split(" · ")[0],
			hasPins: text?.includes("Pinned") ?? true,
			hasBand,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the caption of card 2.4 of the cash flow names no periods, so the title of its image names them. */
export const SavedImageOfTheComparison: Story = {
	globals: { ...WIDTHS.desktop, theme: "light" },
	play: async ({ canvasElement }) => {
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Cash flow" }),
		);

		const expectedResult =
			"Free Cash Flow vs Net Income · FY2014 to FY2026 · USD";

		const { title } = await savedImage(canvasElement, /^2\.4/);
		const result = title;

		await expect(result).toBe(expectedResult);
	},
};
