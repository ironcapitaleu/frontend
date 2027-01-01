import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

import type { FinancialsBlock, FiscalPeriod } from "@/lib/company/companyFile";
import { parseCompanyFile } from "@/lib/company/parseCompanyFile";
import { cutValueTicks } from "@/test/cutValueTicks";
import { pointerAtMiddle } from "@/test/pointerAtMiddle";
import { goldCompanyFiles } from "@/test/fixtures/company/gold-company-files";
import type { ChartPeriod, ChartSeries, ChartSeriesProps } from "./ChartCard";
import { formatInUnit } from "./format";
import { PeriodBarChart } from "./PeriodBarChart";
import type { PeriodRange } from "./periodRange";

/** The latest 20 quarters, five fiscal years (DESIGN.md §8 "The period window"). */
const QUARTER_WINDOW = 20;

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const meta = parseCompanyFile(goldCompanyFiles.META);
const amazon = parseCompanyFile(goldCompanyFiles.AMZN);

const usd = (value: number) => formatInUnit(value, "usd");
const percent = (value: number) => formatInUnit(value, "percent");

function toChartPeriods(periods: readonly FiscalPeriod[]): ChartPeriod[] {
	return periods.map(({ label, endsOn }) => ({ label, end: endsOn }));
}

/** One series of the lines of `block`, with its derived flags. */
function lineSeries(
	block: FinancialsBlock,
	concept: string,
	name: string,
): ChartSeries {
	const derived = block.derived(concept);
	return {
		key: concept,
		name,
		points: block
			.line(concept)
			.map((value, index) => ({ value, derived: derived[index] })),
		format: usd,
	};
}

/** Keeps the latest `count` periods of a chart. */
function latest(
	{ periods, series }: ChartSeriesProps,
	count: number,
): ChartSeriesProps {
	return {
		periods: periods.slice(-count),
		series: series.map((one) => ({
			...one,
			points: one.points.slice(-count),
		})),
	};
}

/** Card 1.1: Apple revenue and net income by fiscal year. */
const APPLE_REVENUE_AND_NET_INCOME: ChartSeriesProps = {
	periods: toChartPeriods(apple.financials.annual.periods),
	series: [
		lineSeries(apple.financials.annual, "Revenue", "Revenue"),
		lineSeries(apple.financials.annual, "NetIncome", "Net income"),
	],
};

/** Apple revenue by quarter. Each fourth quarter is derived: the year minus three quarters. */
const APPLE_QUARTERLY_REVENUE: ChartSeriesProps = latest(
	{
		periods: toChartPeriods(apple.financials.quarterly.periods),
		series: [lineSeries(apple.financials.quarterly, "Revenue", "Revenue")],
	},
	QUARTER_WINDOW,
);

/** Card 1.3: Apple revenue growth, one series with the latest year in `primary`. */
const APPLE_REVENUE_GROWTH: ChartSeriesProps = {
	periods: toChartPeriods(apple.financials.annual.periods),
	series: [
		{
			key: "revenueGrowth",
			name: "Revenue growth",
			points: apple.financials.annual.metrics.revenueGrowth.map((value) => ({
				value,
			})),
			format: percent,
		},
	],
};

/** Apple capital expenditures. FY2015 has no value in the file. */
const APPLE_CAPITAL_EXPENDITURES: ChartSeriesProps = {
	periods: APPLE_REVENUE_AND_NET_INCOME.periods,
	series: [
		lineSeries(
			apple.financials.annual,
			"CapitalExpenditures",
			"Capital expenditures",
		),
	],
};

/** Card 3.2: Meta operating income by segment. Reality Labs runs at a loss. */
const META_OPERATING_INCOME_BY_SEGMENT: ChartSeriesProps = {
	periods: toChartPeriods(meta.segments.fiscalYears),
	series: meta.segments.segments.map((segment) => ({
		key: segment.member,
		name: segment.name,
		points: segment.operatingIncome.map((value) => ({ value })),
		format: usd,
	})),
};

/** Card 3.1: Apple revenue by segment. Every part is positive, so the parts stack. */
const APPLE_REVENUE_BY_SEGMENT: ChartSeriesProps = {
	periods: toChartPeriods(apple.segments.fiscalYears),
	series: apple.segments.segments.map((segment) => ({
		key: segment.member,
		name: segment.name,
		points: segment.revenue.map((value) => ({ value })),
		format: usd,
	})),
};

/** Made-up parts of a whole: the second part turns to a loss in FY2024 and FY2025. */
const STACKED_LOSS: ChartSeriesProps = {
	periods: [2022, 2023, 2024, 2025].map((year) => ({
		label: `FY${year}`,
		end: `${year}-12-31`,
	})),
	series: [
		{
			key: "core",
			name: "Core",
			points: [8e9, 9e9, 10e9, 11e9].map((value) => ({ value })),
			format: usd,
		},
		{
			key: "new",
			name: "New business",
			points: [1e9, 0.5e9, -2e9, -3e9].map((value) => ({ value })),
			format: usd,
		},
	],
};

/** Made-up parts of a whole: the second part has no value in any period. */
const EMPTY_PART: ChartSeriesProps = {
	periods: STACKED_LOSS.periods,
	series: ["Insurance", "Pilot", "Railroad"].map((name, index) => ({
		key: name,
		name,
		points: STACKED_LOSS.periods.map(() => ({
			value: index === 1 ? null : 20e9 - index * 5e9,
		})),
		format: usd,
	})),
};

/** A count of shares, written in full. */
const shares = (value: number) => value.toLocaleString("en-US");

/**
 * Share classes in the proportions of Berkshire Hathaway, rounded: class A
 * is under 0.05% of the count, so to scale it draws under 1 px.
 */
const SMALL_PART: ChartSeriesProps = {
	periods: [2022, 2023, 2024, 2025].map((year) => ({
		label: `FY${year}`,
		end: `${year}-12-31`,
	})),
	series: [
		{
			key: "classA",
			name: "Class A",
			points: [590e3, 565e3, 540e3, 515e3].map((value) => ({ value })),
			format: shares,
		},
		{
			key: "classB",
			name: "Class B",
			points: [1.3e9, 1.32e9, 1.35e9, 1.38e9].map((value) => ({ value })),
			format: shares,
		},
	],
};

/** Made-up values: FY2023 of the first series is missing, and FY2024 is a reported zero. */
const MISSING_AND_ZERO: ChartSeriesProps = {
	periods: [2021, 2022, 2023, 2024, 2025].map((year) => ({
		label: `FY${year}`,
		end: `${year}-12-31`,
	})),
	series: [
		{
			key: "buybacks",
			name: "Repurchases",
			points: [4e9, 5e9, null, 0, 6e9].map((value) => ({ value })),
			format: usd,
		},
		{
			key: "dividends",
			name: "Dividends",
			points: [2e9, 2.2e9, 2.4e9, 2.5e9, 2.7e9].map((value) => ({ value })),
			format: usd,
		},
	],
};

/** Amazon research and development: the file holds no value for it. */
const AMAZON_RESEARCH_DEVELOPMENT: ChartSeriesProps = {
	periods: toChartPeriods(amazon.financials.annual.periods),
	series: [
		lineSeries(
			amazon.financials.annual,
			"ResearchDevelopment",
			"Research and development",
		),
	],
};

const meta_: Meta<typeof PeriodBarChart> = {
	title: "Company/PeriodBarChart",
	component: PeriodBarChart,
	tags: ["autodocs"],
	args: {
		...APPLE_REVENUE_AND_NET_INCOME,
		label: "Revenue and net income, FY2014 to FY2026",
	},
	decorators: [
		(Story) => (
			<div className="p-4">
				<Story />
			</div>
		),
	],
};

export default meta_;

type Story = StoryObj<typeof PeriodBarChart>;

/** Returns the top edge of the zero rule on the screen, in px. */
function zeroRuleTop(canvasElement: HTMLElement): number {
	const rule = canvasElement.querySelector(".recharts-reference-line line");
	if (!rule) throw new Error("The chart has no zero rule");
	return rule.getBoundingClientRect().top;
}

/** Counts the negative marks that draw below the zero rule, by where they sit on the screen. */
function marksBelowZero(canvasElement: HTMLElement): number {
	const zero = zeroRuleTop(canvasElement);
	return [...canvasElement.querySelectorAll('[data-mark="negative"]')].filter(
		(mark) => mark.getBoundingClientRect().top >= zero,
	).length;
}

/** Card 1.1: Apple revenue and net income, two series side by side. */
export const RevenueAndNetIncome: Story = {};

/** Card 1.1 in the light theme. */
export const RevenueAndNetIncomeLight: Story = {
	globals: { theme: "light" },
};

/**
 * Card 3.2: Meta operating income by segment, side by side. A part can be a
 * loss, so the segments do not stack. The losses of Reality Labs draw below
 * the zero line, each against zero.
 */
export const OperatingIncomeBySegment: Story = {
	args: {
		...META_OPERATING_INCOME_BY_SEGMENT,
		label: "Operating income by segment, FY2019 to FY2025",
	},
	play: async ({ canvasElement }) => {
		const expectedResult = 7;

		const result = marksBelowZero(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/** Card 3.2 in the light theme. */
export const OperatingIncomeBySegmentLight: Story = {
	...OperatingIncomeBySegment,
	globals: { theme: "light" },
};

/** Card 3.1: Apple revenue by segment, five parts stacked in the order of the legend. */
export const RevenueBySegment: Story = {
	args: {
		...APPLE_REVENUE_BY_SEGMENT,
		label: "Revenue by segment, FY2015 to FY2026",
		layout: "stacked",
	},
};

/** Card 3.1 in the light theme. */
export const RevenueBySegmentLight: Story = {
	...RevenueBySegment,
	globals: { theme: "light" },
};

/**
 * Play test: a stacked part that turns to a loss draws below the zero line,
 * whatever its place in the legend. The made-up second part loses money in
 * FY2024 and FY2025.
 */
export const StackedLoss: Story = {
	args: {
		...STACKED_LOSS,
		label: "Operating income by part, FY2022 to FY2025",
		layout: "stacked",
	},
	play: async ({ canvasElement }) => {
		const expectedResult = 2;

		const result = marksBelowZero(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: a part under 2% of the plot draws at the floor of 2%, so class
 * A shows (DESIGN.md §3 "Values of very different sizes").
 */
export const SmallPartAtFloor: Story = {
	args: {
		...SMALL_PART,
		label: "Shares outstanding by class, FY2022 to FY2025",
		layout: "stacked",
	},
	play: async ({ canvasElement }) => {
		const plot = canvasElement.querySelector(".recharts-cartesian-grid");
		const mark = canvasElement.querySelector('[data-series="0"]');
		if (!plot || !mark)
			throw new Error("The chart draws no plot or no class A mark");
		const floor = 0.02 * plot.getBoundingClientRect().height;

		const result = mark.getBoundingClientRect().height;

		await expect(result).toBeGreaterThanOrEqual(floor - 1.5);
	},
};

/** Play test: a chart with a raised part says so in a line under the chart. */
export const SmallPartNote: Story = {
	args: SmallPartAtFloor.args,
	play: async ({ canvasElement }) => {
		const expectedResult = "Small parts draw taller than their value.";

		const result = within(canvasElement).getByText(expectedResult).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a chart with no raised part draws no line about raised parts. */
export const NoRaisedNote: Story = {
	args: {
		...SMALL_PART,
		series: SMALL_PART.series.map((entry) => ({
			...entry,
			points: [1.3e9, 1.32e9, 1.35e9, 1.38e9].map((value) => ({ value })),
		})),
		label: "Shares outstanding by class, FY2022 to FY2025",
		layout: "stacked",
	},
	play: async ({ canvasElement }) => {
		const expectedResult = null;

		const result = within(canvasElement).queryByText(
			"Small parts draw taller than their value.",
		);

		await expect(result).toBe(expectedResult);
	},
};

/** The raised part in the light theme. */
export const SmallPartAtFloorLight: Story = {
	...SmallPartAtFloor,
	globals: { theme: "light" },
};

/**
 * Apple revenue for the latest 20 quarters. Each fourth quarter is derived,
 * so it draws hatched, and the legend adds "Derived quarter". The axis prints
 * one label per fiscal year.
 */
export const DerivedQuarters: Story = {
	args: {
		...APPLE_QUARTERLY_REVENUE,
		label: "Revenue, Q1 FY2022 to Q4 FY2026",
	},
	play: async ({ canvasElement }) => {
		const expectedResult = "Derived quarter";

		const result = within(canvasElement).getByRole("listitem").textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** The derived quarters in the light theme. */
export const DerivedQuartersLight: Story = {
	...DerivedQuarters,
	globals: { theme: "light" },
};

/** Card 1.3: Apple revenue growth, one series with the latest year in `primary`. */
export const LatestInPrimary: Story = {
	args: {
		...APPLE_REVENUE_GROWTH,
		label: "Revenue growth, FY2014 to FY2026",
		emphasizeLatest: true,
		formatTick: (value: number) => `${Math.round(value * 100)}%`,
	},
};

/** The latest year in `primary`, in the light theme. */
export const LatestInPrimaryLight: Story = {
	...LatestInPrimary,
	globals: { theme: "light" },
};

/**
 * Play test: a missing value draws nothing and keeps its slot, and a reported
 * zero draws a 1 px mark on the zero line.
 */
export const MissingAndZero: Story = {
	args: {
		...MISSING_AND_ZERO,
		label: "Repurchases and dividends, FY2021 to FY2025",
	},
	play: async ({ canvasElement, step }) => {
		await step("eight bars and one zero mark draw", async () => {
			const expectedResult = { bars: 8, zeros: 1 };

			const result = {
				bars: canvasElement.querySelectorAll('[data-mark="positive"]').length,
				zeros: canvasElement.querySelectorAll('[data-mark="zero"]').length,
			};

			await expect(result).toEqual(expectedResult);
		});

		await step("the zero mark sits on the zero rule, above it", async () => {
			const expectedResult = true;

			const mark = canvasElement.querySelector('[data-mark="zero"]');
			const bottom = mark?.getBoundingClientRect().bottom ?? Number.NaN;
			const result = Math.abs(bottom - zeroRuleTop(canvasElement)) <= 0.5;

			await expect(result).toBe(expectedResult);
		});

		await step("FY2023 draws no repurchases bar", async () => {
			const expectedResult = null;

			const result = canvasElement.querySelector(
				'[data-period="2"][data-series="0"]',
			);

			await expect(result).toBe(expectedResult);
		});
	},
};

/** A missing value and a reported zero in the light theme. */
export const MissingAndZeroLight: Story = {
	...MissingAndZero,
	globals: { theme: "light" },
};

/**
 * Play test: the Amazon file holds no research and development. The chart
 * draws no plot, no bar, and no zero, and says that the file holds no values.
 */
export const NoValues: Story = {
	args: {
		...AMAZON_RESEARCH_DEVELOPMENT,
		label: "Research and development, FY2014 to FY2025",
	},
	play: async ({ canvasElement }) => {
		const expectedResult = {
			text: "The company file holds no values for this chart.",
			plots: 0,
		};

		const result = {
			text: canvasElement.querySelector('[data-slot="period-bar-chart"]')
				?.textContent,
			plots: canvasElement.querySelectorAll("svg.recharts-surface").length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** No values, in the light theme. */
export const NoValuesLight: Story = {
	...NoValues,
	globals: { theme: "light" },
};

/** Tabs to the plot, which shows the tooltip of the first period. */
async function focusFirstPeriod(canvasElement: HTMLElement) {
	await userEvent.tab();
	return within(canvasElement);
}

/**
 * Play test: the plot is one tab stop. The arrow keys move the tooltip
 * between periods, and it lists every series of the period. `Escape` hides it. FY2015 has no capital expenditures,
 * so its row reads "no value".
 */
export const Keyboard: Story = {
	args: {
		...APPLE_CAPITAL_EXPENDITURES,
		label: "Capital expenditures, FY2014 to FY2026",
	},
	play: async ({ canvasElement, step }) => {
		const page = await focusFirstPeriod(canvasElement);

		await step("Tab shows the first period", async () => {
			const expectedResult = "FY2014 · Oct 2013 – Sep 2014";

			const result = await page.findByText(expectedResult);

			await expect(result.textContent).toBe(expectedResult);
		});

		await step("the right arrow moves to the next period", async () => {
			await userEvent.keyboard("{ArrowRight}");
			const expectedResult = "Capital expendituresno value";

			const result = await waitFor(() => {
				const tooltip = canvasElement.querySelector(
					'[data-slot="period-tooltip"]',
				);
				if (!tooltip?.textContent?.includes("FY2015")) throw new Error();
				return tooltip.querySelector("dl")?.textContent;
			});

			await expect(result).toBe(expectedResult);
		});

		await step("the left arrow moves back", async () => {
			await userEvent.keyboard("{ArrowLeft}");
			const expectedResult = "FY2014 · Oct 2013 – Sep 2014";

			const result = await page.findByText(expectedResult);

			await expect(result.textContent).toBe(expectedResult);
		});

		await step("Escape hides the tooltip and does nothing else", async () => {
			const { defaultView } = canvasElement.ownerDocument;
			const claimed: boolean[] = [];
			defaultView?.addEventListener(
				"keydown",
				(event) => claimed.push(event.defaultPrevented),
				{ once: true },
			);
			await userEvent.keyboard("{Escape}");
			const expectedResult = { visibility: "hidden", claimed: [true] };

			const result = await waitFor(() => {
				const wrapper = canvasElement.querySelector(
					".recharts-tooltip-wrapper",
				);
				if (!(wrapper instanceof HTMLElement)) throw new Error();
				const { visibility } = getComputedStyle(wrapper);
				if (visibility !== "hidden") throw new Error();
				return { visibility, claimed };
			});

			await expect(result).toEqual(expectedResult);
		});
	},
};

/**
 * Play test: a derived quarter adds "derived" to its tooltip row. Tab shows
 * Q1 FY2022, the first quarter in the chart, so three right arrows reach
 * Q4 FY2022.
 */
export const DerivedTooltip: Story = {
	args: DerivedQuarters.args,
	play: async ({ canvasElement }) => {
		await focusFirstPeriod(canvasElement);
		await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
		const expectedResult = "Revenue$90.1B derived";

		const result = await waitFor(() => {
			const tooltip = canvasElement.querySelector(
				'[data-slot="period-tooltip"]',
			);
			if (!tooltip?.textContent?.includes("Q4 FY2022")) throw new Error();
			return tooltip.querySelector("dl")?.textContent;
		});

		await expect(result).toBe(expectedResult);
	},
};

/** Taps an element with a touch, as a phone does. */
function tapAt(element: Element | null) {
	if (!element) throw new Error("Nothing to tap");
	pointerAtMiddle(element, "pointerdown", { pointerType: "touch" });
}

/** Moves the pointer to the middle of the bar of `period` and `series`. */
function pointAt(canvasElement: HTMLElement, period: number, series: number) {
	const bar = canvasElement.querySelector(
		`[data-period="${period}"][data-series="${series}"]`,
	);
	if (!bar) throw new Error(`No bar for period ${period}, series ${series}`);
	pointerAtMiddle(bar);
}

/**
 * Play test: the pointer on one bar shows that bar only. The tooltip names
 * its series and value, with the period on a quiet line under it, and the
 * other bars fade.
 */
export const HoverOneBar: Story = {
	play: async ({ canvasElement, step }) => {
		pointAt(canvasElement, 2, 1);

		await step("the tooltip shows the net income of FY2016", async () => {
			const expectedResult = "Net income$45.7BFY2016 · Oct 2015 – Sep 2016";

			const result = await waitFor(() => {
				const tooltip = canvasElement.querySelector(
					'[data-slot="period-tooltip"]',
				);
				if (!tooltip) throw new Error();
				return tooltip.textContent;
			});

			await expect(result).toBe(expectedResult);
		});

		await step("the other bars fade", async () => {
			const expectedResult = { hovered: "1", other: "0.4" };

			const result = {
				hovered: canvasElement
					.querySelector('[data-period="2"][data-series="1"]')
					?.getAttribute("opacity"),
				other: canvasElement
					.querySelector('[data-period="2"][data-series="0"]')
					?.getAttribute("opacity"),
			};

			await expect(result).toEqual(expectedResult);
		});

		await step("the tooltip covers no bar of the period", async () => {
			const expectedResult = false;
			pointAt(canvasElement, 2, 0);

			const tooltip = await waitFor(() => {
				const found = canvasElement.querySelector(
					'[data-slot="period-tooltip"]',
				);
				if (!found?.textContent?.startsWith("Revenue")) throw new Error();
				return found.getBoundingClientRect();
			});
			const result = [
				...canvasElement.querySelectorAll('[data-period="2"]'),
			].some((bar) => {
				const box = bar.getBoundingClientRect();
				return box.right > tooltip.left && box.left < tooltip.right;
			});

			await expect(result).toBe(expectedResult);
		});

		await step(
			"the tooltip covers no bar of the latest period, on its left",
			async () => {
				const expectedResult = false;
				pointAt(canvasElement, 12, 1);

				const tooltip = await waitFor(() => {
					const found = canvasElement.querySelector(
						'[data-slot="period-tooltip"]',
					);
					if (!found?.textContent?.includes("FY2026")) throw new Error();
					return found.getBoundingClientRect();
				});
				const result = [
					...canvasElement.querySelectorAll('[data-period="12"]'),
				].some((bar) => {
					const box = bar.getBoundingClientRect();
					return box.right > tooltip.left && box.left < tooltip.right;
				});

				await expect(result).toBe(expectedResult);
			},
		);
	},
};

/** A tap on a bar, a tap outside, then the keyboard: the tooltip shows. */
export const TapThenKeyboard: Story = {
	args: {
		...APPLE_CAPITAL_EXPENDITURES,
		label: "Capital expenditures, FY2014 to FY2026",
	},
	play: async ({ canvasElement }) => {
		const tooltipShows = () =>
			canvasElement.querySelector('[data-slot="period-tooltip"]') !== null;
		tapAt(canvasElement.querySelector('[data-period="3"]'));
		await waitFor(() => {
			if (!tooltipShows()) throw new Error();
		});
		tapAt(document.body);
		await waitFor(() => {
			if (tooltipShows()) throw new Error();
		});
		const page = await focusFirstPeriod(canvasElement);
		const expectedResult = "visible";

		const label = await page.findByText("FY2014 · Oct 2013 – Sep 2014");
		const result = getComputedStyle(
			label.closest(".recharts-tooltip-wrapper") ?? label,
		).visibility;

		await expect(result).toBe(expectedResult);
	},
};

/** Shows a chart with a button that keeps only its latest five periods. */
function ChartThatLosesPeriods({
	start = APPLE_REVENUE_AND_NET_INCOME,
	layout,
	label = "Revenue and net income",
}: {
	readonly start?: ChartSeriesProps;
	readonly layout?: "grouped" | "stacked";
	readonly label?: string;
}) {
	const [data, setData] = useState(start);
	return (
		<div className="grid gap-2">
			<button type="button" onClick={() => setData(latest(data, 5))}>
				Latest five years
			</button>
			<PeriodBarChart {...data} layout={layout} label={label} />
		</div>
	);
}

/**
 * Play test: stacked bars lose periods, as when the Segments tab switches from
 * the business segments to the products of a company with fewer years. The
 * chart redraws the five periods that stay across the whole plot, so the
 * fifth of them moves from the left half to the right end.
 */
export const StackedDataLosesPeriods: Story = {
	render: () => (
		<ChartThatLosesPeriods
			start={APPLE_REVENUE_BY_SEGMENT}
			layout="stacked"
			label="Revenue by segment"
		/>
	),
	play: async ({ canvasElement }) => {
		const fifthBarLeft = () => {
			const bar = canvasElement.querySelector('[data-period="4"]');
			if (!bar) throw new Error("No bar for period 4");
			return bar.getBoundingClientRect().left;
		};
		const leftBefore = await waitFor(fifthBarLeft);
		within(canvasElement)
			.getByRole("button", { name: "Latest five years" })
			.click();
		const expectedResult = { periods: 5, moved: true };

		await waitFor(() => {
			if (fifthBarLeft() <= leftBefore)
				throw new Error("The bars still stand in the slots of 12 periods");
		});
		const result = {
			periods: new Set(
				[...canvasElement.querySelectorAll("[data-period]")].map((bar) =>
					bar.getAttribute("data-period"),
				),
			).size,
			moved: fifthBarLeft() > leftBefore,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: the data changes while the pointer rests on a bar of a period
 * that the new data lacks. The chart draws the new periods and shows no tooltip.
 */
export const DataChangesUnderPointer: Story = {
	render: () => <ChartThatLosesPeriods />,
	play: async ({ canvasElement }) => {
		const tooltipShows = () =>
			canvasElement.querySelector('[data-slot="period-tooltip"]') !== null;
		pointAt(canvasElement, 12, 1);
		await waitFor(() => {
			if (!tooltipShows()) throw new Error();
		});
		// `click()` sends no pointerdown, so the tap-outside handler stays out of this test.
		within(canvasElement)
			.getByRole("button", { name: "Latest five years" })
			.click();
		const expectedResult = { periods: 5, tooltipShows: false };

		await waitFor(() => {
			if (canvasElement.querySelector('[data-period="5"]')) throw new Error();
		});
		const result = {
			periods: new Set(
				[...canvasElement.querySelectorAll("[data-period]")].map((bar) =>
					bar.getAttribute("data-period"),
				),
			).size,
			tooltipShows: tooltipShows(),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Shows a chart whose parent builds new arrays of the same data on each render. */
function ChartThatRerenders() {
	const [renders, setRenders] = useState(0);
	const data = latest(APPLE_REVENUE_AND_NET_INCOME, 5);
	return (
		<div className="grid gap-2">
			<button type="button" onClick={() => setRenders((count) => count + 1)}>
				Render again
			</button>
			<output>Renders: {renders}</output>
			<PeriodBarChart {...data} label="Revenue and net income" />
		</div>
	);
}

/**
 * Play test: the parent renders again with new arrays of the same periods and
 * series while the pointer rests on a bar. The tooltip stays.
 */
export const SameDataUnderPointer: Story = {
	render: () => <ChartThatRerenders />,
	play: async ({ canvasElement }) => {
		const tooltip = () =>
			canvasElement.querySelector('[data-slot="period-tooltip"]');
		pointAt(canvasElement, 4, 1);
		await waitFor(() => {
			if (!tooltip()) throw new Error();
		});
		// `click()` sends no pointerdown, so the tap-outside handler stays out of this test.
		within(canvasElement).getByRole("button", { name: "Render again" }).click();
		await within(canvasElement).findByText("Renders: 1");
		const expectedResult = true;

		const result = tooltip() !== null;

		await expect(result).toBe(expectedResult);
	},
};

/** The pointer on one bar, in the light theme. */
export const HoverOneBarLight: Story = {
	...HoverOneBar,
	globals: { theme: "light" },
};

/** Card 1.1 on a phone, 320 px wide. */
export const Phone: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** Card 3.2 on a desktop, in the light theme. */
export const Desktop: Story = {
	args: OperatingIncomeBySegment.args,
	globals: {
		theme: "light",
		viewport: { value: "desktop", isRotated: false },
	},
};

/**
 * A click on "Net income" in the legend focuses it. The revenue bars fade to
 * 0.25.
 */
export const LegendFocus: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "0.25";

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Net income" }),
		);
		const result = canvasElement
			.querySelector('[data-series="0"]')
			?.getAttribute("opacity");

		await expect(result).toBe(expectedResult);
	},
};

/** The legend focus in the light theme. */
export const LegendFocusLight: Story = {
	...LegendFocus,
	globals: { theme: "light" },
};

/**
 * Play test: a short chart of changes colored by sign, with `positive` below
 * zero and `negative` above it, as card 4.1 draws the change in shares.
 */
export const SignColors: Story = {
	args: {
		label: "Change in common shares outstanding",
		periods: toChartPeriods(meta.shares.map(({ period }) => period)).slice(-8),
		series: [
			{
				key: "change",
				name: "Change",
				points: [0.004, -0.002, 0.003, -0.011, 0.001, -0.006, 0.002, 0.003].map(
					(value) => ({ value }),
				),
				format: percent,
			},
		],
		signColors: { below: "var(--positive)", above: "var(--negative)" },
		short: true,
	},
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"negative",
			"positive",
			"negative",
			"positive",
			"negative",
			"positive",
			"negative",
			"negative",
		].map((sign) => `var(--${sign})`);

		const result = await waitFor(() => {
			const fills = [...canvasElement.querySelectorAll("[data-mark]")].map(
				(bar) => bar.getAttribute("fill"),
			);
			if (fills.length < 8) throw new Error("Not every bar has drawn yet");
			return fills;
		});

		await expect(result).toEqual(expectedResult);
	},
};

/** Card 4.1: Apple common shares outstanding at the latest 20 quarter ends, a chart of levels. */
const APPLE_SHARES: ChartSeriesProps = latest(
	{
		periods: toChartPeriods(apple.shares.map(({ period }) => period)),
		series: [
			{
				key: "sharesOutstanding",
				name: "Common shares outstanding",
				points: apple.shares.map(({ sharesOutstanding }) => ({
					value: sharesOutstanding,
				})),
				format: (value) => formatInUnit(value, "shares"),
			},
		],
	},
	QUARTER_WINDOW,
);

/** Made-up share counts. Two of them fall in Q4 FY2019, so two periods share that label. */
const TWO_COUNTS_IN_ONE_QUARTER: ChartSeriesProps = {
	periods: [
		{ label: "Q3 FY2019", end: "2019-09-30" },
		{ label: "Q4 FY2019", end: "2019-10-25" },
		{ label: "Q4 FY2019", end: "2019-12-31" },
		{ label: "Q1 FY2020", end: "2020-03-31" },
		{ label: "Q2 FY2020", end: "2020-06-30" },
	],
	series: [
		{
			key: "sharesOutstanding",
			name: "Common shares outstanding",
			points: [100e6, 150e6, 160e6, 170e6, 180e6].map((value) => ({ value })),
			format: (value) => formatInUnit(value, "shares"),
		},
	],
};

/** Shows common shares outstanding, of Apple by default, with a range that the reader picks. Only a chart of levels takes a range. */
function ChartWithRange({
	data = APPLE_SHARES,
	label = "Common shares outstanding, the latest 20 quarters",
}: {
	data?: ChartSeriesProps;
	label?: string;
}) {
	const [range, setRange] = useState<PeriodRange | null>(null);
	return (
		<PeriodBarChart
			{...data}
			label={label}
			emphasizeLatest
			range={range}
			rangeColor="var(--positive)"
			onRange={setRange}
		/>
	);
}

/** Sends a pointer event of `type` to the middle of the bar of `period`. */
function pointerOn(
	canvasElement: HTMLElement,
	type: string,
	period: number,
	pointerType = "mouse",
) {
	const bar = canvasElement.querySelector(`[data-period="${period}"]`);
	if (!bar) throw new Error(`No bar for period ${period}`);
	pointerAtMiddle(bar, type, { pointerType });
}

/** Returns the periods whose bars draw in full. */
async function fullBars(canvasElement: HTMLElement, count: number) {
	return waitFor(() => {
		const full = [...canvasElement.querySelectorAll("[data-period]")]
			.filter((bar) => bar.getAttribute("opacity") === "1")
			.map((bar) => bar.getAttribute("data-period"));
		if (full.length !== count) throw new Error(`${full.length} bars in full`);
		return full;
	});
}

/**
 * Play test: a drag from the third quarter to the sixth picks a range. A band
 * marks it, and the bars outside it fade.
 */
export const RangeByDrag: Story = {
	render: () => <ChartWithRange />,
	play: async ({ canvasElement }) => {
		await waitFor(() => {
			if (!canvasElement.querySelector('[data-period="5"]')) throw new Error();
		});
		pointerOn(canvasElement, "pointerdown", 2);
		pointerOn(canvasElement, "pointermove", 4);
		pointerOn(canvasElement, "pointermove", 5);
		pointerOn(canvasElement, "pointerup", 5);

		const expectedResult = ["2", "3", "4", "5"];

		const result = await fullBars(canvasElement, 4);

		await expect(result).toEqual(expectedResult);
	},
};

/** The range picked by a drag, in the light theme. */
export const RangeByDragLight: Story = {
	...RangeByDrag,
	globals: { theme: "light" },
};

/**
 * Play test: a phone picks a range by two taps, on the first period and then
 * on the last.
 */
export const RangeByTaps: Story = {
	render: () => <ChartWithRange />,
	play: async ({ canvasElement }) => {
		await waitFor(() => {
			if (!canvasElement.querySelector('[data-period="7"]')) throw new Error();
		});
		pointerOn(canvasElement, "pointerup", 7, "touch");
		pointerOn(canvasElement, "pointerup", 5, "touch");

		const expectedResult = ["5", "6", "7"];

		const result = await fullBars(canvasElement, 3);

		await expect(result).toEqual(expectedResult);
	},
};

/** The first Escape hides the tooltip of the mouse. The second one belongs to the page. */
export const EscapeHidesTheTooltipOfTheMouse: Story = {
	play: async ({ canvasElement }) => {
		pointAt(canvasElement, 2, 1);
		const tooltipShows = () => {
			const tooltip = canvasElement.querySelector(
				'[data-slot="period-tooltip"]',
			);
			return (
				tooltip !== null && getComputedStyle(tooltip).visibility !== "hidden"
			);
		};
		await waitFor(() => {
			if (!tooltipShows()) throw new Error("The tooltip does not show yet");
		});
		const claimed: boolean[] = [];
		const note = (event: KeyboardEvent) => claimed.push(event.defaultPrevented);
		const { defaultView } = canvasElement.ownerDocument;
		defaultView?.addEventListener("keydown", note);

		const expectedResult = [true, false];

		await userEvent.keyboard("{Escape}");
		await waitFor(() => {
			if (tooltipShows()) throw new Error("The tooltip still shows");
		});
		await userEvent.keyboard("{Escape}");
		defaultView?.removeEventListener("keydown", note);

		await expect(claimed).toEqual(expectedResult);
	},
};

/**
 * Play test: Shift and the right arrow reach one period further each time,
 * and `Escape` clears the range.
 */
export const RangeByKeyboard: Story = {
	render: () => <ChartWithRange />,
	play: async ({ canvasElement, step }) => {
		await focusFirstPeriod(canvasElement);

		await step(
			"Shift and the right arrow pick the first three periods",
			async () => {
				await userEvent.keyboard("{Shift>}{ArrowRight}{ArrowRight}{/Shift}");
				const expectedResult = ["0", "1", "2"];

				const result = await fullBars(canvasElement, 3);

				await expect(result).toEqual(expectedResult);
			},
		);

		await step("Escape clears the range", async () => {
			await userEvent.keyboard("{Escape}");
			const expectedResult = null;

			const result = await waitFor(() => {
				const band = canvasElement.querySelector('[data-part="range"]');
				if (band) throw new Error("The band still draws");
				return band;
			});

			await expect(result).toBe(expectedResult);
		});
	},
};

/** Play test: a made-up change of 11,800%. The value axis grows, so each tick shows in full. */
export const LongTicks: Story = {
	args: {
		periods: STACKED_LOSS.periods,
		series: [
			{
				key: "change",
				name: "Change",
				points: [0.1, 118, -0.5, 0.2].map((value) => ({ value })),
				format: percent,
			},
		],
		label: "Change by fiscal year, FY2022 to FY2025",
		formatTick: (value) => `${Math.round(value * 100)}%`,
	},
	play: async ({ canvasElement }) => {
		const expectedResult: string[] = [];

		const result = await cutValueTicks(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** Returns the value that the tooltip shows, once it is `value`. */
function shownCount(canvasElement: HTMLElement, value: string) {
	return waitFor(() => {
		const shown = canvasElement.querySelector(
			'[data-slot="period-tooltip"] dd',
		)?.textContent;
		if (shown !== value) throw new Error(`The tooltip shows ${shown}`);
		return shown;
	});
}

/**
 * Play test: two share counts fall in one quarter, so two periods share a
 * label. Each keeps its own bar, and the pointer, the arrow keys, and a drag
 * reach both.
 */
export const TwoPeriodsWithOneLabel: Story = {
	render: () => (
		<ChartWithRange
			data={TWO_COUNTS_IN_ONE_QUARTER}
			label="Common shares outstanding, Q3 FY2019 to Q2 FY2020"
		/>
	),
	play: async ({ canvasElement, step }) => {
		await step("the pointer reads each of the two counts", async () => {
			const expectedResult = ["150.0M", "160.0M"];

			pointAt(canvasElement, 1, 0);
			const first = await shownCount(canvasElement, expectedResult[0]);
			pointAt(canvasElement, 2, 0);
			const second = await shownCount(canvasElement, expectedResult[1]);
			const result = [first, second];

			await expect(result).toEqual(expectedResult);
		});

		await step("a drag picks the two counts", async () => {
			pointerOn(canvasElement, "pointerdown", 1);
			pointerOn(canvasElement, "pointermove", 2);
			pointerOn(canvasElement, "pointerup", 2);
			const expectedResult = ["1", "2"];

			const result = await fullBars(canvasElement, 2);

			await expect(result).toEqual(expectedResult);
		});

		await step("the arrow keys reach each of the two counts", async () => {
			await userEvent.keyboard("{Escape}");
			await focusFirstPeriod(canvasElement);
			const expectedResult = ["150.0M", "160.0M"];

			await userEvent.keyboard("{ArrowRight}");
			const first = await shownCount(canvasElement, expectedResult[0]);
			await userEvent.keyboard("{ArrowRight}");
			const second = await shownCount(canvasElement, expectedResult[1]);
			const result = [first, second];

			await expect(result).toEqual(expectedResult);
		});
	},
};

/** The middle part has no value, so the legend leaves it out. The third part keeps the third color. */
export const PartWithNoValue: Story = {
	args: {
		...EMPTY_PART,
		label: "Operating income by segment, FY2022 to FY2025",
	},
};
