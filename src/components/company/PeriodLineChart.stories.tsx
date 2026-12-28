import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

import type { FinancialsBlock, FiscalPeriod } from "@/lib/company/companyFile";
import type { Nullable } from "@/lib/company/types";
import { parseCompanyFile } from "@/lib/company/parseCompanyFile";
import { cutValueTicks } from "@/test/cutValueTicks";
import { goldCompanyFiles } from "@/test/fixtures/company/gold-company-files";
import { DRAWN_LINE } from "@/test/lineTargets";
import type { ChartPeriod, ChartSeries, ChartSeriesProps } from "./ChartCard";
import { formatInUnit } from "./format";
import { PeriodLineChart } from "./PeriodLineChart";
import { axisLabelText } from "./periodChart";

/** The latest 20 quarters, five fiscal years (DESIGN.md §8 "The period window"). */
const QUARTER_WINDOW = 20;

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const nvidia = parseCompanyFile(goldCompanyFiles.NVDA);
const amazon = parseCompanyFile(goldCompanyFiles.AMZN);
const metaPlatforms = parseCompanyFile(goldCompanyFiles.META);

const percent = (value: number) => formatInUnit(value, "percent");
const shares = (value: number) => formatInUnit(value, "shares");
const percentTick = (value: number) => `${Math.round(value * 100)}%`;

function toChartPeriods(periods: readonly FiscalPeriod[]): ChartPeriod[] {
	return periods.map(({ label, endsOn }) => ({ label, end: endsOn }));
}

/** One series of percent values, with the derived flags when the file gives them. */
function percentSeries(
	key: string,
	name: string,
	values: readonly Nullable<number>[],
	derived: readonly boolean[] = [],
): ChartSeries {
	return {
		key,
		name,
		points: values.map((value, index) => ({
			value,
			derived: derived[index] === true,
		})),
		format: percent,
	};
}

/** Card 1.2 of `block`: the gross, operating, and net margin. */
function margins(block: FinancialsBlock): ChartSeriesProps {
	return {
		periods: toChartPeriods(block.periods),
		series: [
			percentSeries("gross", "Gross margin", block.metrics.grossMargin),
			percentSeries(
				"operating",
				"Operating margin",
				block.metrics.operatingMargin,
			),
			percentSeries("net", "Net margin", block.metrics.netMargin),
		],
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

/** Card 1.2: Apple margins by fiscal year. */
const APPLE_MARGINS = margins(apple.financials.annual);

/** Card 1.6: NVIDIA common shares outstanding at every balance sheet date. */
const NVIDIA_SHARES: ChartSeriesProps = {
	periods: nvidia.shares.map(({ period }) => ({
		label: period.label,
		end: period.endsOn,
	})),
	series: [
		{
			key: "sharesOutstanding",
			name: "Common shares outstanding",
			points: nvidia.shares.map(({ sharesOutstanding }) => ({
				value: sharesOutstanding,
			})),
			format: shares,
		},
	],
};

/** Card 1.7: Amazon R&D share by fiscal year. The file holds no value. */
const AMAZON_RESEARCH_SHARE: ChartSeriesProps = {
	periods: toChartPeriods(amazon.financials.annual.periods),
	series: [
		percentSeries(
			"researchDevelopmentShare",
			"R&D share",
			amazon.financials.annual.metrics.researchDevelopmentShare,
		),
	],
};

/**
 * Card 1.7 by quarter: Apple R&D share. Each fourth quarter of R&D is derived,
 * the year minus three quarters, so its share is derived too.
 */
const APPLE_QUARTERLY_RESEARCH_SHARE: ChartSeriesProps = latest(
	{
		periods: toChartPeriods(apple.financials.quarterly.periods),
		series: [
			percentSeries(
				"researchDevelopmentShare",
				"R&D share",
				apple.financials.quarterly.metrics.researchDevelopmentShare,
				apple.financials.quarterly.derived("ResearchDevelopment"),
			),
		],
	},
	QUARTER_WINDOW,
);

/** Apple free cash flow margin. FY2015 has no value, so FY2014 stands alone. */
const APPLE_FREE_CASH_FLOW_MARGIN: ChartSeriesProps = {
	periods: toChartPeriods(apple.financials.annual.periods),
	series: [
		percentSeries(
			"freeCashFlowMargin",
			"Free cash flow margin",
			apple.financials.annual.metrics.freeCashFlowMargin,
		),
	],
};

/** Card 3.4: Apple operating margin by business segment. The five ends lie close together. */
const APPLE_SEGMENT_MARGINS: ChartSeriesProps = {
	periods: toChartPeriods(apple.segments.fiscalYears),
	series: apple.segments.segments
		.filter(({ axis }) => axis === "business")
		.map((segment) =>
			percentSeries(
				segment.member,
				segment.name,
				segment.revenue.map((revenue, index) => {
					const income = segment.operatingIncome[index];
					return revenue === null || income === null || revenue <= 0
						? null
						: income / revenue;
				}),
			),
		),
};

/**
 * Card 3.4: Meta operating margin by business segment. Reality Labs loses
 * more than its revenue every year, so each of its margins passes −100%.
 */
const META_SEGMENT_MARGINS: ChartSeriesProps = {
	periods: toChartPeriods(metaPlatforms.segments.fiscalYears),
	series: metaPlatforms.segments.segments
		.filter(({ axis }) => axis === "business")
		.map((segment) =>
			percentSeries(
				segment.member,
				segment.name,
				segment.revenue.map((revenue, index) => {
					const income = segment.operatingIncome[index];
					return revenue === null || income === null || revenue <= 0
						? null
						: income / revenue;
				}),
			),
		),
};

const meta: Meta<typeof PeriodLineChart> = {
	title: "Company/PeriodLineChart",
	component: PeriodLineChart,
	tags: ["autodocs"],
	args: {
		...APPLE_MARGINS,
		label: "Margins, FY2014 to FY2026",
		formatTick: percentTick,
	},
	decorators: [
		(Story) => (
			<div className="p-4">
				<Story />
			</div>
		),
	],
};

export default meta;

type Story = StoryObj<typeof PeriodLineChart>;

/** Returns the text of each end label, top to bottom of the series order. */
function endLabels(canvasElement: HTMLElement): string[] {
	return [
		...canvasElement.querySelectorAll('[data-slot="end-labels"] text'),
	].map((label) => label.textContent ?? "");
}

/**
 * Waits until the chart has chosen whether to draw the end labels, and
 * returns the choice: `"true"` or `"false"`.
 */
function endLabelChoice(canvasElement: HTMLElement): Promise<string> {
	return waitFor(() => {
		const choice = canvasElement
			.querySelector('[data-slot="end-labels"]')
			?.getAttribute("data-fits");
		if (!choice) throw new Error();
		return choice;
	});
}

/**
 * Moves the mouse over the plot, at the x of the period axis label of
 * `label`, which the axis writes in short, such as `FY23` for `Q4 FY2023`.
 */
function pointAtPeriod(canvasElement: HTMLElement, label: string) {
	const tick = [
		...canvasElement.querySelectorAll(".recharts-xAxis-tick-labels text"),
	].find((text) => text.textContent === axisLabelText(label));
	const plot = canvasElement.querySelector(".recharts-wrapper");
	if (!tick || !plot) throw new Error(`No period axis label ${label}`);
	const { left, width } = tick.getBoundingClientRect();
	const { top, height } = plot.getBoundingClientRect();
	plot.dispatchEvent(
		new MouseEvent("mousemove", {
			bubbles: true,
			clientX: left + width / 2,
			clientY: top + height / 2,
		}),
	);
}

/** Waits for the tooltip that names `period`, and returns it. */
function tooltipOf(canvasElement: HTMLElement, period: string) {
	return waitFor(() => {
		const tooltip = canvasElement.querySelector('[data-slot="period-tooltip"]');
		if (!tooltip?.textContent?.includes(period)) throw new Error();
		return tooltip;
	});
}

/**
 * Card 1.2: Apple margins, three lines. Each line ends in a marker, and the
 * ends lie far enough apart to carry their name and latest value.
 */
export const Margins: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = [
			"Gross margin 48.8%",
			"Operating margin 33.0%",
			"Net margin 27.6%",
		];

		await endLabelChoice(canvasElement);
		const result = endLabels(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** Card 1.2 in the light theme. */
export const MarginsLight: Story = {
	...Margins,
	globals: { theme: "light" },
};

/**
 * Play test: card 1.2 at the width of a card in one column of a desktop,
 * 540 px. The labels take at most a third of the chart, so they show.
 */
export const MarginsAtCardWidth: Story = {
	...Margins,
	decorators: [
		(Story) => (
			<div className="w-[540px]">
				<Story />
			</div>
		),
	],
};

/**
 * Play test: Apple's twelve margins at 320 px. The axis prints every third
 * fiscal year, with even gaps, and always the latest.
 */
export const EvenPeriodLabels: Story = {
	args: { ...APPLE_SEGMENT_MARGINS, label: "Operating margin by segment" },
	decorators: [
		(Story) => (
			<div className="w-[320px]">
				<Story />
			</div>
		),
	],
	play: async ({ canvasElement }) => {
		const expectedResult = ["FY17", "FY20", "FY23", "FY26"];

		const result = await waitFor(() => {
			const labels = [
				...canvasElement.querySelectorAll(".recharts-xAxis-tick-labels text"),
			].map((label) => label.textContent ?? "");
			if (labels.at(-1) !== "FY26") {
				throw new Error("The period axis does not end on FY26");
			}
			return labels;
		});

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Card 1.6: NVIDIA common shares outstanding. The values lie far from zero, so the
 * value axis spans the values alone.
 */
export const SharesOutstanding: Story = {
	args: {
		...NVIDIA_SHARES,
		label: "Common shares outstanding, Q4 FY2014 to Q2 FY2027",
		holdsZero: false,
		formatTick: undefined,
	},
	play: async ({ canvasElement }) => {
		const expectedResult = "21B";

		const result = await waitFor(() => {
			const tick = canvasElement.querySelector(
				".recharts-yAxis-tick-labels text",
			);
			if (!tick) throw new Error();
			return tick.textContent;
		});

		await expect(result).toBe(expectedResult);
	},
};

/** Card 1.6 in the light theme. */
export const SharesOutstandingLight: Story = {
	...SharesOutstanding,
	globals: { theme: "light" },
};

/**
 * Card 1.7: the Amazon file holds no R&D share. The chart draws no plot, no
 * line, and no zero, and says that the file holds no values.
 */
export const NoValues: Story = {
	args: {
		...AMAZON_RESEARCH_SHARE,
		label: "R&D share, FY2014 to FY2025",
	},
	play: async ({ canvasElement }) => {
		const expectedResult = {
			text: "The company file holds no values for this chart.",
			plots: 0,
		};

		const result = {
			text: canvasElement.querySelector('[data-slot="period-line-chart"]')
				?.textContent,
			plots: canvasElement.querySelectorAll("svg.recharts-surface").length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Card 1.7 with no values, in the light theme. */
export const NoValuesLight: Story = {
	...NoValues,
	globals: { theme: "light" },
};

/**
 * Play test: a missing value breaks the line. Apple has no free cash flow
 * margin for FY2015, so the line has two parts, and FY2014 stands alone with
 * a marker.
 */
export const GapBreaksLine: Story = {
	args: {
		...APPLE_FREE_CASH_FLOW_MARGIN,
		label: "Free cash flow margin, FY2014 to FY2026",
	},
	play: async ({ canvasElement }) => {
		const expectedResult = { parts: 2, markedPeriods: ["0", "12"] };

		const path = await waitFor(() => {
			const found = canvasElement.querySelector(
				`${DRAWN_LINE} .recharts-line-curve`,
			);
			if (!found) throw new Error();
			return found.getAttribute("d") ?? "";
		});
		const result = {
			parts: path.match(/M/g)?.length,
			markedPeriods: [...canvasElement.querySelectorAll("[data-marker]")].map(
				(marker) => marker.getAttribute("data-period"),
			),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The broken line in the light theme. */
export const GapBreaksLineLight: Story = {
	...GapBreaksLine,
	globals: { theme: "light" },
};

/**
 * Card 1.7 by quarter: Apple R&D share for the latest 20 quarters. Each
 * fourth quarter is derived, so it keeps a hollow marker, and the legend adds
 * "Derived quarter". The axis prints one label per fiscal year.
 */
export const DerivedQuarters: Story = {
	args: {
		...APPLE_QUARTERLY_RESEARCH_SHARE,
		label: "R&D share, Q1 FY2022 to Q4 FY2026",
	},
	play: async ({ canvasElement }) => {
		const expectedResult = { legend: "Derived quarter", hollow: 5 };

		const result = {
			legend: within(canvasElement).getByRole("listitem").textContent,
			hollow: canvasElement.querySelectorAll('[data-marker="hollow"]').length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** The derived quarters in the light theme. */
export const DerivedQuartersLight: Story = {
	...DerivedQuarters,
	globals: { theme: "light" },
};

/** Play test: the pointer on a derived quarter marks it with a hollow marker. */
export const DerivedUnderPointer: Story = {
	args: DerivedQuarters.args,
	play: async ({ canvasElement }) => {
		pointAtPeriod(canvasElement, "Q4 FY2023");
		const expectedResult = "hollow";

		const result = await waitFor(() => {
			const marker = canvasElement.querySelector(
				".recharts-active-dot [data-marker]",
			);
			if (!marker) throw new Error();
			return marker.getAttribute("data-marker");
		});

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Card 3.4: Apple operating margin by segment. The ends of the five lines
 * collide, so no line carries a label. The legend names the lines.
 */
export const EndLabelsCollide: Story = {
	args: {
		...APPLE_SEGMENT_MARGINS,
		label: "Operating margin by segment, FY2015 to FY2026",
	},
	play: async ({ canvasElement }) => {
		const expectedResult = { labelsFit: "false", legendEntries: 5 };

		const result = {
			labelsFit: await endLabelChoice(canvasElement),
			legendEntries: within(canvasElement).getAllByRole("listitem").length,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/** Card 3.4 in the light theme. */
export const EndLabelsCollideLight: Story = {
	...EndLabelsCollide,
	globals: { theme: "light" },
};

/**
 * Play test: card 3.4 of Meta with the axis bounded at −100% and 100%. Each
 * of the seven margins of Reality Labs draws on the lower bound as a
 * triangle, and the legend names the bound.
 */
export const BoundedAxis: Story = {
	args: {
		...META_SEGMENT_MARGINS,
		label: "Operating margin by segment, FY2019 to FY2025",
		bounds: { low: -1, high: 1 },
	},
	play: async ({ canvasElement }) => {
		const expectedResult = { triangles: 7, legend: true };

		const result = await waitFor(() => {
			const triangles = canvasElement.querySelectorAll(
				'[data-marker="below"]',
			).length;
			if (triangles === 0) throw new Error("No marker has drawn yet");
			return {
				triangles,
				legend: within(canvasElement).queryByText(/^Below -100%$/) !== null,
			};
		});

		await expect(result).toEqual(expectedResult);
	},
};

/** Card 3.4 of Meta with a bounded axis, in the light theme. */
export const BoundedAxisLight: Story = {
	...BoundedAxis,
	globals: { theme: "light" },
};

/**
 * Play test: the pointer shows the whole period. A hairline snaps to the
 * period, and the tooltip lists every line, to the right of the hairline.
 */
export const HoverShowsWholePeriod: Story = {
	play: async ({ canvasElement }) => {
		pointAtPeriod(canvasElement, "FY2018");
		const expectedResult = {
			rows: "Gross margin38.3%Operating margin26.7%Net margin22.4%",
			clearOfHairline: true,
		};

		const tooltip = await tooltipOf(canvasElement, "FY2018");
		const hairline = canvasElement.querySelector(".recharts-tooltip-cursor");
		const result = {
			rows: tooltip.querySelector("dl")?.textContent,
			clearOfHairline:
				tooltip.getBoundingClientRect().left >
				(hairline?.getBoundingClientRect().right ?? Number.POSITIVE_INFINITY),
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: the plot is one tab stop. The arrow keys move the tooltip
 * between periods, and it lists every line of the period.
 */
export const Keyboard: Story = {
	play: async ({ canvasElement }) => {
		// The three legend entries come first in the tab order, then the plot.
		for (let entry = 0; entry < 4; entry += 1) await userEvent.tab();
		await tooltipOf(canvasElement, "FY2014");
		await userEvent.keyboard("{ArrowRight}");
		const expectedResult =
			"Gross margin40.1%Operating margin30.5%Net margin22.8%";

		const tooltip = await tooltipOf(canvasElement, "FY2015");
		const result = tooltip.querySelector("dl")?.textContent;

		await expect(result).toBe(expectedResult);
	},
};

/** The first Escape hides the tooltip and does nothing else. The second one belongs to the page. */
export const EscapeHidesTheTooltip: Story = {
	play: async ({ canvasElement }) => {
		// The three legend entries come first in the tab order, then the plot.
		for (let entry = 0; entry < 4; entry += 1) await userEvent.tab();
		await tooltipOf(canvasElement, "FY2014");
		const claimed: boolean[] = [];
		const note = (event: KeyboardEvent) => claimed.push(event.defaultPrevented);
		const { defaultView } = canvasElement.ownerDocument;
		defaultView?.addEventListener("keydown", note);

		const expectedResult = [true, false];

		await userEvent.keyboard("{Escape}");
		await waitFor(() => {
			const tooltip = canvasElement.querySelector(
				'[data-slot="period-tooltip"]',
			);
			if (tooltip && getComputedStyle(tooltip).visibility !== "hidden") {
				throw new Error("The tooltip still shows");
			}
		});
		await userEvent.keyboard("{Escape}");
		defaultView?.removeEventListener("keydown", note);

		await expect(claimed).toEqual(expectedResult);
	},
};

/** The first Escape hides the tooltip of the mouse. The second one belongs to the page. */
export const EscapeHidesTheTooltipOfTheMouse: Story = {
	play: async ({ canvasElement }) => {
		pointAtPeriod(canvasElement, "FY2018");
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

/** Keeps the earliest `count` periods of a chart. */
function earliest(
	{ periods, series }: ChartSeriesProps,
	count: number,
): ChartSeriesProps {
	return {
		periods: periods.slice(0, count),
		series: series.map((one) => ({
			...one,
			points: one.points.slice(0, count),
		})),
	};
}

/** Shows a chart with a button that keeps only its earliest five periods. */
function ChartThatLosesPeriods() {
	const [data, setData] = useState(APPLE_MARGINS);
	return (
		<div className="grid gap-2">
			<button type="button" onClick={() => setData(earliest(data, 5))}>
				Earliest five years
			</button>
			<PeriodLineChart {...data} label="Margins" formatTick={percentTick} />
		</div>
	);
}

/**
 * Play test: the data changes while the pointer rests on FY2026, a period
 * that the new data lacks. The chart draws the five new periods, and the
 * tooltip names FY2018, the new period under the pointer.
 */
export const DataChangesUnderPointer: Story = {
	render: () => <ChartThatLosesPeriods />,
	play: async ({ canvasElement }) => {
		pointAtPeriod(canvasElement, "FY2026");
		await tooltipOf(canvasElement, "FY2026");
		// `click()` sends no mouse move, so the pointer stays where it rests.
		within(canvasElement)
			.getByRole("button", { name: "Earliest five years" })
			.click();
		const expectedResult = {
			periods: 5,
			tooltipPeriod: "FY2018 · Oct 2017 – Sep 2018",
		};

		const tooltip = await tooltipOf(canvasElement, "FY2018");
		const result = {
			periods: canvasElement.querySelectorAll(
				".recharts-xAxis-tick-labels text",
			).length,
			tooltipPeriod: tooltip.lastElementChild?.textContent,
		};

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: card 1.2 on a phone. The labels take more than a third of the
 * chart width, so none shows.
 */
export const Phone: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const expectedResult = "false";

		const result = await endLabelChoice(canvasElement);

		await expect(result).toBe(expectedResult);
	},
};

/** Card 1.6 on a desktop, in the light theme. */
export const Desktop: Story = {
	args: SharesOutstanding.args,
	globals: {
		theme: "light",
		viewport: { value: "desktop", isRotated: false },
	},
};

/** Returns the opacity of each line, in the order of the series. */
function lineOpacities(canvasElement: HTMLElement): string[] {
	return [...canvasElement.querySelectorAll(DRAWN_LINE)]
		.map((line) => ({
			name: line.querySelector("path")?.getAttribute("name") ?? "",
			opacity: getComputedStyle(line).opacity,
		}))
		.sort(
			(a, b) =>
				APPLE_MARGINS.series.findIndex(({ name }) => name === a.name) -
				APPLE_MARGINS.series.findIndex(({ name }) => name === b.name),
		)
		.map(({ opacity }) => opacity);
}

/** Waits for the fade of 150 ms, then reads the opacity of each line. */
function settledOpacities(canvasElement: HTMLElement, expected: string[]) {
	return waitFor(() => {
		const opacities = lineOpacities(canvasElement);
		if (opacities.join() !== expected.join())
			throw new Error(
				`[UnexpectedLineOpacities] The lines did not settle, Reason: 'Opacities ${opacities.join()}, expected ${expected.join()}'`,
			);
		return opacities;
	});
}

/** A click on "Net margin" focuses it. The other lines fade to 0.25. */
export const OneFocus: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = ["0.25", "0.25", "1"];

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Net margin" }),
		);
		const result = await settledOpacities(canvasElement, expectedResult);

		await expect(result).toEqual(expectedResult);
	},
};

/** One focus in the light theme. */
export const OneFocusLight: Story = {
	...OneFocus,
	globals: { theme: "light" },
};

/** Two clicks focus the gross and the net margin. The operating margin fades. */
export const TwoFocused: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const expectedResult = ["1", "0.25", "1"];

		await userEvent.click(canvas.getByRole("button", { name: "Gross margin" }));
		await userEvent.click(canvas.getByRole("button", { name: "Net margin" }));
		const result = await settledOpacities(canvasElement, expectedResult);

		await expect(result).toEqual(expectedResult);
	},
};

/** Two focused in the light theme. */
export const TwoFocusedLight: Story = {
	...TwoFocused,
	globals: { theme: "light" },
};

/** A hover on "Operating margin" previews it alone, and the pointer leaving ends the preview. */
export const HoverPreview: Story = {
	play: async ({ canvasElement, step }) => {
		const entry = within(canvasElement).getByRole("button", {
			name: "Operating margin",
		});
		await step(
			"The hover keeps the operating margin at full color",
			async () => {
				const expectedResult = ["0.25", "1", "0.25"];

				await userEvent.hover(entry);
				const result = await settledOpacities(canvasElement, expectedResult);

				await expect(result).toEqual(expectedResult);
			},
		);
		await step("The pointer leaving shows every line again", async () => {
			const expectedResult = ["1", "1", "1"];

			await userEvent.unhover(entry);
			const result = await settledOpacities(canvasElement, expectedResult);

			await expect(result).toEqual(expectedResult);
		});
	},
};

/** Returns the widths of the lines now, in the order of the series. */
function lineWidths(canvasElement: HTMLElement) {
	return APPLE_MARGINS.series.map(({ name }) => {
		const path = canvasElement.querySelector(
			`${DRAWN_LINE} path[name="${name}"]`,
		);
		return path ? getComputedStyle(path).strokeWidth : "none";
	});
}

/** Returns the settled widths of the lines, in the order of the series, once they equal `expected`. */
function settledWidths(canvasElement: HTMLElement, expected: string[]) {
	return waitFor(() => {
		const widths = lineWidths(canvasElement);
		if (widths.join() !== expected.join())
			throw new Error(
				`[UnexpectedLineWidths] The lines did not settle, Reason: 'Widths ${widths.join()}, expected ${expected.join()}'`,
			);
		return widths;
	});
}

/** Play test: a hover on "Operating margin" lifts its line to 3 px. */
export const HoverLifts: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = ["2px", "3px", "2px"];

		await userEvent.hover(
			within(canvasElement).getByRole("button", { name: "Operating margin" }),
		);
		const result = await settledWidths(canvasElement, expectedResult);

		await expect(result).toEqual(expectedResult);
	},
};

/** Play test: a focused line stays lifted after the pointer leaves. */
export const FocusLifts: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = ["2px", "2px", "3px"];

		const entry = within(canvasElement).getByRole("button", {
			name: "Net margin",
		});
		await userEvent.click(entry);
		await userEvent.unhover(entry);
		const result = await settledWidths(canvasElement, expectedResult);

		await expect(result).toEqual(expectedResult);
	},
};

/** The hover preview in the light theme. */
export const HoverPreviewLight: Story = {
	...HoverPreview,
	globals: { theme: "light" },
};

/** The mouse within 12 px of the net margin line previews it, as a hover on its legend entry does. */
export const MarkHoverPreview: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = ["0.25", "0.25", "1"];

		await userEvent.pointer(await nearNetMargin(canvasElement));
		const result = await settledOpacities(canvasElement, expectedResult);

		await expect(result).toEqual(expectedResult);
	},
};

/** Returns the point 20 px left of the marker of the net margin, within 12 px of its line, and the plot under it. */
async function nearNetMargin(canvasElement: HTMLElement) {
	const marker = await waitFor(() => {
		const found = canvasElement.querySelector('[data-series="2"][data-marker]');
		if (!found) throw new Error();
		return found;
	});
	const { left, top, width, height } = marker.getBoundingClientRect();
	return {
		coords: { clientX: left + width / 2 - 20, clientY: top + height / 2 },
		target: canvasElement.querySelector(".recharts-surface") as Element,
	};
}

/** Clicks 20 px left of the marker of the net margin, within 12 px of its line. */
async function clickNearNetMargin(canvasElement: HTMLElement) {
	await userEvent.pointer({
		keys: "[MouseLeft]",
		...(await nearNetMargin(canvasElement)),
	});
}

/**
 * Play test: a click within 12 px of the net margin line focuses it, as a
 * click on its legend entry does. The entry turns pressed.
 */
export const MarkClickFocus: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "true";

		await clickNearNetMargin(canvasElement);
		const result = within(canvasElement)
			.getByRole("button", { name: "Net margin" })
			.getAttribute("aria-pressed");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: a second click near the net margin line clears its focus, as on its legend entry. */
export const MarkClickTwice: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "false";

		await clickNearNetMargin(canvasElement);
		await clickNearNetMargin(canvasElement);
		const result = within(canvasElement)
			.getByRole("button", { name: "Net margin" })
			.getAttribute("aria-pressed");

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: the mouse within 12 px of a line that a click focuses shows a hand. */
export const MarkHoverShowsHand: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "pointer";

		await userEvent.pointer(await nearNetMargin(canvasElement));
		const result = await waitFor(() => {
			const wrapper = canvasElement.querySelector(".recharts-wrapper");
			const cursor = wrapper ? getComputedStyle(wrapper).cursor : "none";
			if (cursor !== expectedResult) throw new Error(cursor);
			return cursor;
		});

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: the mouse button held down near the lifted net margin line
 * presses it back to 2 px, as a button presses down.
 */
export const MarkPressFlattens: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = ["2px", "2px", "2px"];

		const near = await nearNetMargin(canvasElement);
		await userEvent.pointer(near);
		await settledWidths(canvasElement, ["2px", "2px", "3px"]);
		await userEvent.pointer({ keys: "[MouseLeft>]", ...near });
		const result = await settledWidths(canvasElement, expectedResult);

		await expect(result).toEqual(expectedResult);
	},
};

/** A wait past the width transition of a line, in ms: twice the `duration-150` of `LINE_LIFT_TRANSITION`. */
const AFTER_LINE_LIFT_MS = 300;

/** Play test: a right press near the lifted net margin line leaves it lifted, as a button ignores it. */
export const MarkRightPressKeepsLift: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = ["2px", "2px", "3px"];

		const near = await nearNetMargin(canvasElement);
		await userEvent.pointer(near);
		await settledWidths(canvasElement, expectedResult);
		await userEvent.pointer({ keys: "[MouseRight>]", ...near });
		// A wrong press starts the width transition, so the widths are read once, after it ends.
		await new Promise((done) => setTimeout(done, AFTER_LINE_LIFT_MS));
		const result = lineWidths(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/**
 * Play test: the chart names itself to a screen reader and carries no SVG
 * title, so the browser shows no tooltip of its own over the chart.
 */
export const NoBrowserTooltip: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "";

		const surface = await waitFor(() => {
			const element = canvasElement.querySelector(".recharts-surface");
			if (!element) throw new Error("The chart has not drawn");
			return element;
		});
		const result = surface.querySelector("title")?.textContent ?? "";

		await expect(result).toBe(expectedResult);
	},
};

/** Play test: the chart takes its name from `label`. */
export const NamedByLabel: Story = {
	play: async ({ canvasElement, args }) => {
		const expectedResult = args.label;

		const surface = await waitFor(() => {
			const element = canvasElement.querySelector(".recharts-surface");
			if (!element) throw new Error("The chart has not drawn");
			return element;
		});
		const result = surface.getAttribute("aria-label");

		await expect(result).toBe(expectedResult);
	},
};

/** Returns the opacity that an element shows: its own times that of each ancestor. */
function shownOpacity(element: Element | null): number {
	let shown = 1;
	for (let node = element; node; node = node.parentElement) {
		shown *= Number(getComputedStyle(node).opacity);
	}
	return shown;
}

/** The end marker of a faded line fades once, to 0.25, as its line does. */
export const FadedMarker: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = 0.25;

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Net margin" }),
		);
		const result = await waitFor(() => {
			const shown = shownOpacity(
				canvasElement.querySelector('[data-series="0"][data-marker]'),
			);
			if (shown !== expectedResult) throw new Error();
			return shown;
		});

		await expect(result).toBe(expectedResult);
	},
};

/** The tooltip keeps every line. The value of a faded line takes `muted-foreground`, and the focused line keeps `foreground`. */
export const FadedTooltipRow: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = [true, true, false];

		await userEvent.click(
			within(canvasElement).getByRole("button", { name: "Net margin" }),
		);
		// The click leaves the keyboard focus on "Net margin". "Show all" comes next, then the plot, which shows the first period.
		await userEvent.tab();
		await userEvent.tab();
		const tooltip = await tooltipOf(canvasElement, "FY2014");
		const result = [...tooltip.querySelectorAll("dd .font-monospace")].map(
			(value) => value.classList.contains("text-muted-foreground"),
		);

		await expect(result).toEqual(expectedResult);
	},
};

const usd = (value: number) => formatInUnit(value, "usd");

/**
 * Play test: card 4.2, Meta's repurchases in `positive` and stock-based
 * compensation in `negative`. A tint fills the room between the lines in the
 * color of the line on top, and the legend states the latest values.
 */
export const TintedGapWithReadout: Story = {
	args: {
		periods: toChartPeriods(metaPlatforms.financials.annual.periods),
		series: [
			{
				key: "repurchases",
				name: "Repurchases",
				points: metaPlatforms.financials.annual
					.line("ShareRepurchases")
					.map((value) => ({ value })),
				format: usd,
			},
			{
				key: "stockBasedCompensation",
				name: "Stock-based compensation",
				points: metaPlatforms.financials.annual
					.line("ShareBasedCompensation")
					.map((value) => ({ value })),
				format: usd,
			},
		],
		label: "Repurchases and stock-based compensation",
		formatTick: undefined,
		colors: ["var(--positive)", "var(--negative)"],
		tintsGap: true,
		readout: true,
	},
	play: async ({ canvasElement }) => {
		const expectedResult = "Repurchases, $26.2B";

		const result = within(canvasElement).getByRole("button", {
			name: /^Repurchases/,
		}).textContent;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: made-up costs of up to 9,800 times the revenue. The value axis
 * grows, so ticks such as `1000000%` show in full.
 */
export const LongTicks: Story = {
	args: {
		periods: [2023, 2024, 2025].map((year) => ({
			label: `FY${year}`,
			end: `${year}-12-31`,
		})),
		series: [
			percentSeries("costShare", "Costs", [12, 640, 9800]),
			percentSeries("researchShare", "R&D", [4, 210, 2400]),
		],
		label: "Costs as a share of revenue, FY2023 to FY2025",
	},
	play: async ({ canvasElement }) => {
		const expectedResult: string[] = [];

		const result = await cutValueTicks(canvasElement);

		await expect(result).toEqual(expectedResult);
	},
};

/** Ticks above 100,000% in the light theme. */
export const LongTicksLight: Story = {
	...LongTicks,
	globals: { theme: "light" },
};

/** Card 1.2 of an insurer: only the net margin has values, so the legend names it alone. */
export const OneLineWithValues: Story = {
	args: {
		...APPLE_MARGINS,
		series: APPLE_MARGINS.series.map((one) =>
			one.key === "net"
				? one
				: { ...one, points: one.points.map(() => ({ value: null })) },
		),
	},
};
