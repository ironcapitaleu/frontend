import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { ChartCard } from "@/components/company/ChartCard";
import { formatInUnit } from "@/components/company/format";
import { parseCompanyFile } from "@/lib/company/parseCompanyFile";
import type { ComparisonMetric } from "@/lib/sideBySide/series";
import { toComparisonCompany } from "@/lib/sideBySide/series";
import type { SideBySidePeriod } from "@/lib/sideBySide/url";
import { cutValueTicks } from "@/test/cutValueTicks";
import { goldCompanyFiles } from "@/test/fixtures/company/gold-company-files";
import {
	clickOnLine,
	DRAWN_LINE,
	HALO_LINE,
	hoverOnLine,
	pressOnLine,
	unhoverLine,
} from "@/test/lineTargets";
import { ComparisonLineChart } from "./ComparisonLineChart";
import { type ComparisonLine, comparisonTable, dayOf } from "./comparisonChart";

const usd = (value: number) => formatInUnit(value, "usd");
const percent = (value: number) => formatInUnit(value, "percent");

/** The lines of `metric` for the companies of `tickers`, in slots 1 and on. An empty ticker is a free slot. */
function linesOf(
	tickers: readonly string[],
	metric: ComparisonMetric,
	period: SideBySidePeriod = "annual",
): ComparisonLine[] {
	return tickers.flatMap((ticker, index) => {
		if (ticker === "") return [];
		const company = toComparisonCompany(
			parseCompanyFile(goldCompanyFiles[ticker]),
			ticker,
		);
		return [
			{
				ticker: company.ticker,
				name: company.name,
				slot: index + 1,
				fiscalYearEndMonth: company.fiscalYearEndMonth,
				points: company.series[period][metric],
				format: usd,
			},
		];
	});
}

/** Apple (September), Microsoft (June), Alphabet and Amazon (December), and NVIDIA (January). */
const FIVE = linesOf(["AAPL", "MSFT", "GOOGL", "AMZN", "NVDA"], "revenue");

const meta: Meta<typeof ComparisonLineChart> = {
	title: "SideBySide/ComparisonLineChart",
	component: ComparisonLineChart,
	tags: ["autodocs"],
	args: { lines: FIVE, period: "annual", label: "Revenue, 2016 to 2026" },
	decorators: [
		(Story) => (
			<div className="p-4">
				<Story />
			</div>
		),
	],
};

/** Presses Tab until the plot holds the keyboard focus. The entries of the readout strip come first. */
async function tabToPlot() {
	for (let presses = 0; presses < 10; presses += 1) {
		if (document.activeElement?.getAttribute("role") === "group") return;
		await userEvent.tab();
	}
}

export default meta;

type Story = StoryObj<typeof ComparisonLineChart>;

/** Five companies whose fiscal years end in January, June, September, and December. */
export const FiveCompanies: Story = {};

/** Five companies in the light theme. */
export const FiveCompaniesLight: Story = { globals: { theme: "light" } };

/** Five companies on the log scale, with ticks at 1, 2, and 5 times a power of ten. */
export const FiveCompaniesLog: Story = { args: { scale: "log" } };

/** The log scale in the light theme. */
export const FiveCompaniesLogLight: Story = {
	args: { scale: "log" },
	globals: { theme: "light" },
};

/** Two companies in slots 1 and 3: NVIDIA keeps `chart-3` while slot 2 is free. */
export const TwoCompanies: Story = {
	args: { lines: linesOf(["AAPL", "", "NVDA"], "revenue") },
};

/** Two companies in the light theme. */
export const TwoCompaniesLight: Story = {
	...TwoCompanies,
	globals: { theme: "light" },
};

/** One company: one line, with the readout strip above it. */
export const OneCompany: Story = {
	args: { lines: linesOf(["AAPL"], "revenue") },
};

/** One company in the light theme. */
export const OneCompanyLight: Story = {
	...OneCompany,
	globals: { theme: "light" },
};

/** Play test: a small chart draws no readout strip, as under the main chart. */
export const Small: Story = {
	args: { size: "small" },
	play: async ({ canvasElement }) => {
		const expectedResult = null;

		const result = within(canvasElement).queryByRole("region", {
			name: "Legend",
		});

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: a small chart at a desktop width. The plot has no half that the
 * tooltip fits in, so the pointer opens the tooltip under the plot, where it
 * covers no line.
 */
export const SmallDesktop: Story = {
	args: { size: "small" },
	globals: { viewport: { value: "desktop" } },
	play: async ({ canvasElement, step }) => {
		const chart = canvasElement.querySelector<HTMLElement>(
			'[data-slot="comparison-line-chart"]',
		);
		if (!chart)
			throw new Error("[MissingChart] The comparison chart did not render");
		const heightBefore = chart.offsetHeight;

		pointAtDate(canvasElement, "2023-08-15");
		const tooltip = await openTooltip(canvasElement);

		await step("the tooltip sits under the plot", async () => {
			const expectedResult = "static";

			const result = getComputedStyle(tooltip).position;

			await expect(result).toBe(expectedResult);
		});

		await step("the chart keeps its height", async () => {
			const expectedResult = heightBefore;

			const result = chart.offsetHeight;

			await expect(result).toBe(expectedResult);
		});
	},
};

/** Play test: at a desktop width, the main chart keeps its tooltip on the plot. */
export const MainDesktop: Story = {
	globals: { viewport: { value: "desktop" } },
	play: async ({ canvasElement }) => {
		const expectedResult = "absolute";

		pointAtDate(canvasElement, "2023-08-15");
		const tooltip = await openTooltip(canvasElement);
		const result = getComputedStyle(tooltip).position;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: under a small chart, a mouse sees a hint that asks to point, not to tap. */
export const SmallMouseHint: Story = {
	args: { size: "small" },
	play: async ({ canvasElement }) => {
		const expectedResult = ["Point at the chart to read a year"];

		const result = [
			...canvasElement.querySelectorAll<HTMLElement>(
				'[data-slot="comparison-tooltip-hint"]',
			),
		]
			.filter((hint) => getComputedStyle(hint).display !== "none")
			.map((hint) => hint.textContent);

		await expect(result).toEqual(expectedResult);
	},
};

/** A small chart at a desktop width in the light theme. */
export const SmallDesktopLight: Story = {
	args: { size: "small" },
	globals: { viewport: { value: "desktop" }, theme: "light" },
};

/** A small chart in the light theme. */
export const SmallLight: Story = {
	args: { size: "small" },
	globals: { theme: "light" },
};

/**
 * Play test: the strip and the plot at a phone width. The keyboard opens the
 * tooltip, which sits under the plot, so it covers no point it names. Its slot
 * keeps its height, so the page under the chart stays still. A hint fills the
 * slot until the tooltip opens. The first stop
 * names two companies, so the tooltip is shorter than its slot and keeps the
 * height of its own rows.
 */
export const Phone: Story = {
	globals: { viewport: { value: "mobile1" } },
	play: async ({ canvasElement, step }) => {
		const chart = canvasElement.querySelector<HTMLElement>(
			'[data-slot="comparison-line-chart"]',
		);
		if (!chart)
			throw new Error("[MissingChart] The comparison chart did not render");
		const heightBefore = chart.offsetHeight;
		const hintBefore = canvasElement.querySelector(
			'[data-slot="comparison-tooltip-hint"]',
		)?.textContent;
		await tabToPlot();
		const tooltip = await waitFor(() => {
			const found = canvasElement.querySelector<HTMLElement>(
				'[data-slot="comparison-tooltip"]',
			);
			if (!found) throw new Error();
			return found;
		});

		await step("the tooltip sits under the plot", async () => {
			const expectedResult = "static";

			const result = getComputedStyle(tooltip).position;

			await expect(result).toBe(expectedResult);
		});

		await step("the hint fills the slot before the tooltip opens", async () => {
			const expectedResult = "Tap the chart to read a year";

			const result = hintBefore;

			await expect(result).toBe(expectedResult);
		});

		await step("the chart keeps its height", async () => {
			const expectedResult = heightBefore;

			const result = chart.offsetHeight;

			await expect(result).toBe(expectedResult);
		});

		const reserveRows = canvasElement.querySelectorAll(
			'[data-slot="comparison-tooltip-reserve"] dt',
		).length;
		if (tooltip.querySelectorAll("dt").length >= reserveRows)
			throw new Error(
				"[UnexpectedFixture] The first stop must name fewer companies than the slot holds",
			);
		await step("the tooltip keeps the height of its rows", async () => {
			const slot = tooltip.parentElement?.offsetHeight ?? 0;
			const expectedResult = true;

			const result = tooltip.offsetHeight < slot;

			await expect(result).toBe(expectedResult);
		});
	},
};

/**
 * Play test: Amazon's net income on the linear scale, with its 2016 value set
 * to 0, so the story shows a zero. The play test checks that the loss of 2022
 * runs the value axis below 0. The `drawnPoints` unit test holds the zero.
 */
export const ZeroAndLoss: Story = {
	args: {
		lines: linesOf(["AMZN"], "net-income").map((line) => ({
			...line,
			points: line.points.map((point, index) =>
				index === 0 ? { ...point, value: 0 } : point,
			),
		})),
		label: "Net income, 2016 to 2025",
	},
	play: async ({ canvasElement }) => {
		const expectedResult = true;

		// The axis draws its ticks once the chart has measured its box.
		const result = () =>
			[
				...canvasElement.querySelectorAll(".recharts-yAxis-tick-labels text"),
			].some((tick) => tick.textContent?.startsWith("−"));

		await waitFor(() => expect(result()).toBe(expectedResult));
	},
};

/** The zero and the loss in the light theme. */
export const ZeroAndLossLight: Story = {
	...ZeroAndLoss,
	globals: { theme: "light" },
};

/**
 * NVIDIA reports no capital expenditures for three quarters, from Q3 2022 to
 * Q1 2023, so its free cash flow breaks there, and a line under the plot names
 * the quarters.
 */
export const Gap: Story = {
	args: {
		lines: linesOf(["MSFT", "NVDA"], "free-cash-flow", "quarterly"),
		period: "quarterly",
		label: "Free cash flow, Q1 2021 to Q3 2026",
	},
	play: async ({ canvasElement }) => {
		const expectedResult = 2;

		const result =
			canvasElement
				.querySelectorAll(
					`[data-slot="comparison-line-chart"] ${DRAWN_LINE} .recharts-line-curve`,
				)[1]
				?.getAttribute("d")
				?.split("M").length ?? 0;

		await expect(result - 1).toBe(expectedResult);
	},
};

/** The gap in the light theme. */
export const GapLight: Story = { ...Gap, globals: { theme: "light" } };

/**
 * Amazon lost money in 2022. The log scale leaves the value out, breaks the
 * line, and names the point under the plot.
 */
export const LogLeavesOutLoss: Story = {
	args: {
		lines: linesOf(["AMZN", "META"], "net-income"),
		scale: "log",
		label: "Net income, 2016 to 2025",
	},
	play: async ({ canvasElement }) => {
		const expectedResult =
			"The log scale leaves out values of 0 or less: AMAZON COM INC, ended 2022-12-31.";

		const result =
			within(canvasElement).getByText(/^The log scale/).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** The left-out loss in the light theme. */
export const LogLeavesOutLossLight: Story = {
	...LogLeavesOutLoss,
	globals: { theme: "light" },
};

/**
 * Play test: Amazon's quarterly free cash flow on the log scale. The quarters
 * that end in December 2021 and December 2022 lie between two losses, so they
 * draw no segment. A marker shows each one, and a third marks the latest value.
 */
export const LogLoneValues: Story = {
	args: {
		lines: linesOf(["AMZN"], "free-cash-flow", "quarterly"),
		period: "quarterly",
		scale: "log",
		label: "Free cash flow, Q1 2021 to Q3 2026",
	},
	play: async ({ canvasElement }) => {
		const expectedResult = 3;

		const result = await waitFor(() => {
			const dots = canvasElement.querySelectorAll(".recharts-reference-dot");
			if (dots.length === 0) throw new Error();
			return dots.length;
		});

		await expect(result).toBe(expectedResult);
	},
};

/** The marked lone values in the light theme. */
export const LogLoneValuesLight: Story = {
	...LogLoneValues,
	globals: { theme: "light" },
};

/** No company file holds a value. The chart draws no plot and says so. */
export const NoValues: Story = {
	args: {
		lines: [
			{
				...FIVE[0],
				points: FIVE[0].points.map((point) => ({ ...point, value: null })),
			},
		],
	},
	play: async ({ canvasElement }) => {
		const expectedResult = {
			text: "The company files hold no values for this chart.",
			plots: 0,
		};

		const result = {
			text: canvasElement.querySelector('[data-slot="comparison-line-chart"]')
				?.textContent,
			plots: canvasElement.querySelectorAll("svg.recharts-surface").length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The chart with no values in the light theme. */
export const NoValuesLight: Story = {
	...NoValues,
	globals: { theme: "light" },
};

/** The chart in its card. "Data" swaps in one column per calendar year. */
export const DataTable: Story = {
	render: (args) => (
		<ChartCard
			title="Revenue"
			caption="USD, 2016 to 2026"
			chart={<ComparisonLineChart {...args} />}
			data={comparisonTable(args.lines, args.period)}
			showsTable
		/>
	),
	play: async ({ canvasElement }) => {
		const expectedResult = "NVIDIA CORP, ends January";

		const result = [...canvasElement.querySelectorAll('th[scope="row"]')].at(
			-1,
		)?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** The table in the light theme. */
export const DataTableLight: Story = {
	...DataTable,
	globals: { theme: "light" },
};

/**
 * Play test: the quarterly table of Apple and Microsoft. Apple's quarter that
 * ends on 1 July 2023 takes Q2 2023, and its quarter that ends on 30 September
 * takes Q3 2023, so no reported quarter is lost.
 */
export const DataTableQuarterly: Story = {
	args: {
		lines: linesOf(["AAPL", "MSFT"], "revenue", "quarterly"),
		period: "quarterly",
		label: "Revenue, Q1 2021 to Q3 2026",
	},
	render: DataTable.render,
	play: async ({ canvasElement }) => {
		const expectedResult = ["$81.8B", "$89.5B"];

		const headers = [...canvasElement.querySelectorAll('th[scope="col"]')].map(
			(header) => header.textContent,
		);
		const apple = canvasElement.querySelector("tbody tr");
		const cellOf = (label: string) =>
			apple?.querySelectorAll("td")[headers.indexOf(label) - 1]?.textContent;
		const result = [cellOf("Q2 2023"), cellOf("Q3 2023")];

		await expect(result).toEqual(expectedResult);
	},
};

/** The quarterly table in the light theme. */
export const DataTableQuarterlyLight: Story = {
	...DataTableQuarterly,
	globals: { theme: "light" },
};

/** Returns the screen x of a date, from the x of the ticks of 2020 and 2024. */
function xOfDate(canvasElement: HTMLElement, isoDate: string): number {
	const tickX = (year: number) => {
		const tick = [
			...canvasElement.querySelectorAll(".recharts-cartesian-axis-tick-value"),
		].find((text) => text.textContent === String(year));
		if (!tick) throw new Error(`No tick for ${year}`);
		const { left, width } = tick.getBoundingClientRect();
		return left + width / 2;
	};
	const from = tickX(2020);
	const share =
		(dayOf(isoDate) - Date.UTC(2020, 0, 1)) /
		(Date.UTC(2024, 0, 1) - Date.UTC(2020, 0, 1));
	return from + share * (tickX(2024) - from);
}

/** Moves the pointer onto the plot at `isoDate`. */
function pointAtDate(canvasElement: HTMLElement, isoDate: string) {
	const plot = canvasElement.querySelector('[role="group"]');
	if (!plot) throw new Error("No plot");
	const { top, height } = plot.getBoundingClientRect();
	plot.dispatchEvent(
		new PointerEvent("pointermove", {
			bubbles: true,
			clientX: xOfDate(canvasElement, isoDate),
			clientY: top + height / 2,
			pointerType: "mouse",
		}),
	);
}

/** Waits for the tooltip to open, and returns it. */
async function openTooltip(canvasElement: HTMLElement) {
	return waitFor(() => {
		const found = canvasElement.querySelector<HTMLElement>(
			'[data-slot="comparison-tooltip"]:not([aria-hidden="true"])',
		);
		if (!found) throw new Error("The tooltip has not opened");
		return found;
	});
}

/** Waits for a tooltip whose text includes `marker`, and returns the end dates it names. */
async function tooltipEnds(canvasElement: HTMLElement, marker: string) {
	return waitFor(() => {
		const tooltip = canvasElement.querySelector(
			'[data-slot="comparison-tooltip"]',
		);
		if (!tooltip?.textContent?.includes(marker)) throw new Error();
		return [...tooltip.querySelectorAll("dt")].map(
			(name) => `${name.textContent} ${name.nextElementSibling?.textContent}`,
		);
	});
}

/**
 * Play test: the pointer in mid-August 2025. Each company shows the period
 * whose end lies nearest: Microsoft's June year, Apple's September year, the
 * December 2025 year of Alphabet and Amazon, and NVIDIA's year that ends in
 * January 2026.
 */
export const NearestPeriod: Story = {
	play: async ({ canvasElement }) => {
		pointAtDate(canvasElement, "2025-08-15");
		const expectedResult = [
			"APPLE INC. 2025-09-27",
			"MICROSOFT CORP 2025-06-30",
			"ALPHABET INC. 2025-12-31",
			"AMAZON COM INC 2025-12-31",
			"NVIDIA CORP 2026-01-25",
		];

		const result = await tooltipEnds(canvasElement, "2026-01-25");

		await expect(result).toEqual(expectedResult);
	},
};

/** Waits until the tooltip is pinned to the given side of the plot, and returns that side. */
async function tooltipSide(canvasElement: HTMLElement, side: "left" | "right") {
	return waitFor(() => {
		const tooltip = canvasElement.querySelector<HTMLElement>(
			'[data-slot="comparison-tooltip"]',
		);
		const found = tooltip?.style.left === "" ? "right" : "left";
		if (!tooltip || found !== side) throw new Error();
		return found;
	});
}

/**
 * Play test: the tooltip sits on the half of the plot away from the pointer.
 * The pointer in 2025 puts it on the left, and the pointer in 2017 on the
 * right.
 */
export const TooltipSide: Story = {
	play: async ({ canvasElement, step }) => {
		await step("the pointer on the right half", async () => {
			pointAtDate(canvasElement, "2025-08-15");
			const expectedResult = "left";

			const result = await tooltipSide(canvasElement, "left");

			await expect(result).toBe(expectedResult);
		});

		await step("the pointer on the left half", async () => {
			pointAtDate(canvasElement, "2017-06-30");
			const expectedResult = "right";

			const result = await tooltipSide(canvasElement, "right");

			await expect(result).toBe(expectedResult);
		});
	},
};

/**
 * Play test: the pointer in mid-March 2016 lies more than half a year from
 * every period end of Apple and Amazon, so only NVIDIA and Microsoft show.
 */
export const NoPeriodNearby: Story = {
	play: async ({ canvasElement }) => {
		pointAtDate(canvasElement, "2016-03-15");
		const expectedResult = [
			"MICROSOFT CORP 2016-06-30",
			"NVIDIA CORP 2016-01-31",
		];

		const result = await tooltipEnds(canvasElement, "2016-01-31");

		await expect(result).toEqual(expectedResult);
	},
};

/** Apple's revenue without its fiscal years 2019 to 2021, so no period ends near 2020. */
const APPLE_WITH_GAP = linesOf(["AAPL"], "revenue").map((line) => ({
	...line,
	points: line.points.filter(
		({ periodEnd }) => periodEnd < "2019-01-01" || periodEnd > "2022-01-01",
	),
}));

/**
 * Play test: a pointer in a gap where no period ends nearby opens no tooltip,
 * and the hint does not come back to ask for a tap again.
 */
export const NoPeriodInGap: Story = {
	args: {
		lines: APPLE_WITH_GAP,
		label: "Revenue, with fiscal years 2019 to 2021 left out",
	},
	play: async ({ canvasElement }) => {
		pointAtDate(canvasElement, "2020-09-01");
		const expectedResult = null;

		const result = await waitFor(() => {
			const hint = canvasElement.querySelector(
				'[data-slot="comparison-tooltip-hint"]',
			);
			if (hint) throw new Error();
			return canvasElement.querySelector('[data-slot="comparison-tooltip"]');
		});

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: the plot is one tab stop. Tab shows the first period end, the
 * right arrow moves to the next, and `Escape` hides the tooltip.
 */
export const Keyboard: Story = {
	play: async ({ canvasElement, step }) => {
		await tabToPlot();

		await step(
			"Tab shows NVIDIA's year that ended in January 2016",
			async () => {
				const expectedResult = [
					"MICROSOFT CORP 2016-06-30",
					"NVIDIA CORP 2016-01-31",
				];

				const result = await tooltipEnds(canvasElement, "2016-01-31");

				await expect(result).toEqual(expectedResult);
			},
		);

		await step(
			"the right arrow moves to Microsoft's June year end",
			async () => {
				await userEvent.keyboard("{ArrowRight}");
				const expectedResult = [
					"APPLE INC. 2016-09-24",
					"MICROSOFT CORP 2016-06-30",
					"ALPHABET INC. 2016-12-31",
					"AMAZON COM INC 2016-12-31",
					"NVIDIA CORP 2016-01-31",
				];

				const result = await tooltipEnds(canvasElement, "2016-09-24");

				await expect(result).toEqual(expectedResult);
			},
		);

		await step("Escape hides the tooltip", async () => {
			await userEvent.keyboard("{Escape}");
			const expectedResult = null;

			const result = await waitFor(() => {
				const tooltip = canvasElement.querySelector(
					'[data-slot="comparison-tooltip"]',
				);
				if (tooltip) throw new Error();
				return tooltip;
			});

			await expect(result).toBe(expectedResult);
		});
	},
};

/**
 * Play test: while the tooltip shows, the markers sit on the periods it
 * names, and the latest-value markers hide.
 */
export const MarkersFollowTooltip: Story = {
	play: async ({ canvasElement }) => {
		await tabToPlot();
		const tooltip = await waitFor(() => {
			const found = canvasElement.querySelector(
				'[data-slot="comparison-tooltip"]',
			);
			if (!found) throw new Error();
			return found;
		});
		const expectedResult = tooltip.querySelectorAll("dt").length;

		const result = canvasElement.querySelectorAll(
			".recharts-reference-dot",
		).length;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a pointer in a gap opens no tooltip, so the latest value keeps its marker. */
export const GapKeepsLatestMarker: Story = {
	args: NoPeriodInGap.args,
	play: async ({ canvasElement }) => {
		pointAtDate(canvasElement, "2020-09-01");
		const expectedResult = 1;

		const result = await waitFor(() => {
			if (canvasElement.querySelector('[data-slot="comparison-tooltip-hint"]'))
				throw new Error();
			return canvasElement.querySelectorAll(".recharts-reference-dot").length;
		});

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: while the tooltip shows the first stop, the two lone quarters of
 * Amazon keep their markers. The latest value takes none, and the first
 * quarter is a loss that the log scale leaves out, so it takes none either.
 */
export const LoneMarkersStayWithTooltip: Story = {
	...LogLoneValues,
	play: async ({ canvasElement }) => {
		const expectedResult = 2;

		await tabToPlot();
		await waitFor(() => {
			if (!canvasElement.querySelector('[data-slot="comparison-tooltip"]'))
				throw new Error();
		});
		const result = canvasElement.querySelectorAll(
			".recharts-reference-dot",
		).length;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: a click on the line of Apple focuses it, as a click on its strip
 * entry does. The entry turns pressed.
 */
export const ClickLine: Story = {
	...TwoCompanies,
	play: async ({ canvasElement }) => {
		const expectedResult = "true";

		await clickOnLine(canvasElement, 0);
		const result = within(canvasElement)
			.getByRole("button", { name: /^APPLE INC/ })
			.getAttribute("aria-pressed");

		await expect(result).toBe(expectedResult);
	},
};

/** Returns the settled widths of the lines of Apple and NVIDIA, once they equal `expected`. */
function settledWidths(canvasElement: HTMLElement, expected: string[]) {
	return waitFor(() => {
		const widths = ["APPLE", "NVIDIA"].map((name) => {
			const line = canvasElement.querySelector(
				`${DRAWN_LINE} path[name^="${name}"]`,
			);
			return line ? getComputedStyle(line).strokeWidth : "none";
		});
		if (widths.join() !== expected.join())
			throw new Error(
				`[UnexpectedLineWidths] The lines did not settle, Reason: 'Widths ${widths.join()}, expected ${expected.join()}'`,
			);
		return widths;
	});
}

/** Returns the opacity of the halo of the line whose name starts with `name`, or `""` when it has none. */
function haloOpacity(canvasElement: HTMLElement, name: string): string {
	const stroke = canvasElement
		.querySelector(`${DRAWN_LINE} path[name^="${name}"]`)
		?.getAttribute("stroke");
	const halo = canvasElement
		.querySelector(`${HALO_LINE} path[stroke="${stroke}"]`)
		?.closest(".recharts-line");
	return halo ? getComputedStyle(halo).opacity : "";
}

/** The widths of the lines of Apple and NVIDIA while the line of Apple is lifted. */
const APPLE_LIFTED = ["3px", "2px"];

/** Play test: the mouse on the line of Apple lifts it alone to 3 px. */
export const HoverLineLifts: Story = {
	...TwoCompanies,
	play: async ({ canvasElement }) => {
		const expectedResult = APPLE_LIFTED;

		await hoverOnLine(canvasElement, 0);
		const result = await settledWidths(canvasElement, expectedResult);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: the mouse button held down on the lifted line of Apple presses
 * it back to 2 px, as a button presses down.
 */
export const PressLineFlattens: Story = {
	...TwoCompanies,
	play: async ({ canvasElement }) => {
		const expectedResult = ["2px", "2px"];

		await hoverOnLine(canvasElement, 0);
		await settledWidths(canvasElement, APPLE_LIFTED);
		await pressOnLine(canvasElement, 0);
		const result = await settledWidths(canvasElement, expectedResult);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: the mouse button held down on the lifted line of Apple hides its halo. */
export const PressLineHidesHalo: Story = {
	...TwoCompanies,
	play: async ({ canvasElement }) => {
		const expectedResult = "0";

		await hoverOnLine(canvasElement, 0);
		await settledWidths(canvasElement, APPLE_LIFTED);
		await pressOnLine(canvasElement, 0);
		const result = await waitFor(() => {
			const opacity = haloOpacity(canvasElement, "APPLE");
			if (opacity !== expectedResult) throw new Error(opacity);
			return opacity;
		});

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: the lift of a hover ends when the pointer leaves the line. */
export const HoverLineSettles: Story = {
	...TwoCompanies,
	play: async ({ canvasElement }) => {
		const expectedResult = ["2px", "2px"];

		await hoverOnLine(canvasElement, 0);
		await settledWidths(canvasElement, APPLE_LIFTED);
		await unhoverLine(canvasElement, 0);
		const result = await settledWidths(canvasElement, expectedResult);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: a click on the line of Apple lifts it to 3 px, and its halo
 * shows. The lift holds after the click, as the focus does.
 */
export const ClickLineLifts: Story = {
	...TwoCompanies,
	play: async ({ canvasElement }) => {
		const expectedResult = { width: "3px", halo: "1" };

		await clickOnLine(canvasElement, 0);
		const result = await waitFor(() => {
			const line = canvasElement.querySelector(
				`${DRAWN_LINE} path[name^="APPLE"]`,
			);
			const found = {
				width: line ? getComputedStyle(line).strokeWidth : "",
				halo: haloOpacity(canvasElement, "APPLE"),
			};
			if (
				found.width !== expectedResult.width ||
				found.halo !== expectedResult.halo
			)
				throw new Error();
			return found;
		});

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a second click on the line of Apple clears the focus, as on its strip entry. */
export const ClickLineTwice: Story = {
	...TwoCompanies,
	play: async ({ canvasElement }) => {
		const expectedResult = "false";

		await clickOnLine(canvasElement, 0);
		await clickOnLine(canvasElement, 0);
		const result = within(canvasElement)
			.getByRole("button", { name: /^APPLE INC/ })
			.getAttribute("aria-pressed");

		await expect(result).toBe(expectedResult);
	},
};

/** Apple's revenue, and a twin 2% above it, so the two lines run a few px apart. */
const APPLE_AND_TWIN: ComparisonLine[] = (() => {
	const [apple] = linesOf(["AAPL"], "revenue");
	return [
		apple,
		{
			...apple,
			ticker: "TWIN",
			name: "Apple twin",
			slot: 2,
			points: apple.points.map((point) => ({
				...point,
				value: point.value === null ? null : point.value * 1.02,
			})),
		},
	];
})();

/**
 * Play test: two lines a few px apart, the twin drawn on top. A click on the
 * stroke of Apple focuses Apple, the nearest line, and not the twin on top.
 */
export const ClickNearestLine: Story = {
	args: { lines: APPLE_AND_TWIN },
	play: async ({ canvasElement }) => {
		const expectedResult = "true";

		await clickOnLine(canvasElement, 0);
		const result = within(canvasElement)
			.getByRole("button", { name: /^APPLE INC/ })
			.getAttribute("aria-pressed");

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: a small chart has no strip. A click on the line of Apple fades
 * the other four lines.
 */
export const SmallClickLine: Story = {
	args: { size: "small" },
	play: async ({ canvasElement }) => {
		const expectedResult = 4;

		await clickOnLine(canvasElement, 0);
		const result = canvasElement.querySelectorAll(
			".recharts-line.opacity-25",
		).length;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a hover on the line of Apple previews it, so the strip entry of NVIDIA fades. */
export const HoverPreview: Story = {
	...TwoCompanies,
	play: async ({ canvasElement }) => {
		const expectedResult = true;

		await hoverOnLine(canvasElement, 0);
		const result = within(canvasElement)
			.getByRole("button", { name: /^NVIDIA CORP/ })
			.classList.contains("opacity-25");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a made-up margin of −120% in the first year. The value axis grows, so each tick shows in full. */
export const LongTicks: Story = {
	args: {
		lines: linesOf(["AMZN"], "revenue").map((line) => ({
			...line,
			points: line.points.map((point, index) => ({
				...point,
				value: index === 0 ? -1.2 : 0.3,
			})),
			format: percent,
		})),
		label: "Operating margin, 2016 to 2025",
		formatTick: percent,
	},
	play: async ({ canvasElement }) => {
		const expectedResult: string[] = [];

		const result = await cutValueTicks(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** The chart as a saved image draws it: a plain legend in place of the strip, and no hint. */
export const InASavedImage: Story = {
	args: { size: "image" },
};

/** The same chart in the dark theme, at a phone width. The plot keeps its height. */
export const InASavedImageOnPhoneDark: Story = {
	args: { size: "image" },
	globals: { viewport: { value: "mobile1" }, theme: "dark" },
};
