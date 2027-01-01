import type * as React from "react";

import { TALL_BUTTON } from "../../../components/company/cardControls";
import { CardNote, ChartCard } from "../../../components/company/ChartCard";
import type { PeriodBarChartProps } from "../../../components/company/PeriodBarChart";
import type { ValueFacts } from "../../../components/company/ValueFactsSheet";
import { Button } from "../../../components/ui/button";
import type {
	CompanyFile,
	CompanyOrigins,
} from "../../../lib/company/companyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import type { StatementKey, TabKey } from "../../../lib/company/types";
import { cn } from "../../../lib/utils";
import { chartSources } from "./chartSources";
import type { OverviewCard } from "./overviewCards";
import { SaveChartButton } from "./SaveChartButton";
import { useFactsSheet } from "./useFactsSheet";
import { factsFigures, valueFacts } from "./valueFacts";

/** The parts of a chart card that a card with facts draws. */
type FactsChart = Pick<OverviewCard, "number" | "title" | "caption" | "data"> &
	Partial<Pick<OverviewCard, "note" | "tableSeries">>;

/** Draws the chart. A bar chart whose bars open the view calls `onBarClick` with the clicked bar. */
type DrawChart = (
	onBarClick: NonNullable<PeriodBarChartProps["onBarClick"]>,
) => React.ReactNode;

/**
 * A {@link ChartFactsCard} on the lines of the statements. Each series of `card`
 * needs a figure in {@link factsFigures}.
 */
export function FactsCard({
	card,
	view,
	...rest
}: {
	card: FactsChart & Pick<OverviewCard, "form">;
	chart: DrawChart;
	picture?: React.ReactNode;
	pictureCaption?: string;
	file: CompanyFile;
	tab: TabKey;
	/** The statement that holds the card, on the Financials tab. */
	statement?: StatementKey;
	view: PeriodView;
	/** The end date of the period that the card states, such as a pinned one. */
	period?: string;
	/** The text that the "?" of the card opens. */
	explainer?: React.ReactNode;
	className?: string;
}) {
	return (
		<ChartFactsCard
			card={card}
			view={view}
			opensOnBarClick={card.form === "bars"}
			factsOf={({ values }, key, end) => {
				const [figure] = factsFigures([{ key }]);
				return figure && valueFacts(rest.file, values, view, figure, end);
			}}
			{...rest}
		/>
	);
}

/**
 * A card of a chart whose values open their filed facts in a `ValueFactsSheet`. A
 * click or a tap on a bar opens the view of its value. A line chart, and a bar
 * chart that picks a range, have only the "Facts" button. The button opens the
 * view of the latest value of the first series, or of the next series when the
 * first one has no value. With `period`, the button opens the first series that
 * has a value in that period. If no series has one, it opens the latest value.
 * The selects of the view reach each other value, so the keyboard opens every
 * value too. A bar chart of two or more series names the click in a hint under
 * the chart. A chart without a value has neither button. The card loads the facts
 * when the view opens for the first time, or when the reader saves the chart. The
 * view names each figure as the chart names its series. "Save as image" saves the
 * chart with the filings behind its values.
 */
export function ChartFactsCard({
	card,
	chart,
	picture,
	pictureTitle = card.title,
	pictureCaption = card.caption,
	opensOnBarClick,
	file,
	tab,
	statement,
	view,
	factsOf,
	period,
	explainer,
	className,
}: {
	card: FactsChart;
	chart: DrawChart;
	/** The chart of the saved image, for a card whose `chart` holds a control or a figure too. */
	picture?: React.ReactNode;
	/** The periods and the unit in the saved image, for a card whose caption does not name the periods. */
	pictureCaption?: string;
	/** The title of the saved image, for a card whose title does not name a choice of the page, such as a class of shares. */
	pictureTitle?: string;
	/** Whether a click on a bar opens the view. `false` for a line chart, and for bars whose drag picks a range. */
	opensOnBarClick: boolean;
	file: CompanyFile;
	/** The tab that holds the card. */
	tab: TabKey;
	/** The statement that holds the card, on the Financials tab. */
	statement?: StatementKey;
	/** The view of the Annual / Quarterly switch that the chart follows. Leave it out on a tab without the switch. */
	view?: PeriodView;
	/** Returns the facts of the series `key` in the period that ends on `end`, from the origins that are `known`. */
	factsOf: (
		known: CompanyOrigins,
		key: string,
		end: string,
	) => ValueFacts | null;
	/** The end date of the period that the card states, such as a pinned one. */
	period?: string;
	/** The text that the "?" of the card opens. */
	explainer?: React.ReactNode;
	className?: string;
}) {
	const { periods, series } = card.data;
	const hasValue = (index: number) =>
		series.some(({ points }) => points[index].value !== null);
	const { show, sheet } = useFactsSheet({
		file,
		factsOf: (known, { key }, end) => factsOf(known, key, end),
		figures: series,
		names: series.map(({ key, name }) => ({ key, label: name })),
		periods: periods
			.filter((_, index) => hasValue(index))
			.map(({ end, label }) => ({ key: end, label }))
			.reverse(),
	});
	// The first series can have no value, such as the free cash flow of a bank.
	const values = series.flatMap(({ key, points }) =>
		periods
			.filter((_, index) => points[index].value !== null)
			.map(({ end }) => ({ key, end }))
			.reverse(),
	);
	const first = values.find(({ end }) => end === period) ?? values[0];
	// A chart of one series gets a legend only in the quarterly view. With the hint, it
	// then grows past its neighbor, and a press on the switch moves the page.
	const showsHint = opensOnBarClick && series.length > 1;
	return (
		<>
			<ChartCard
				number={card.number}
				title={card.title}
				caption={card.caption}
				note={card.note}
				explainer={explainer}
				data={{ periods, series: [...series, ...(card.tableSeries ?? [])] }}
				className={cn("min-w-0", className)}
				actions={
					first !== undefined && (
						<>
							<Button
								variant="outline"
								size="sm"
								className={cn("btn-tactile print:hidden", TALL_BUTTON)}
								aria-haspopup="dialog"
								onClick={() => show(first.key, first.end)}
							>
								Facts
							</Button>
							<SaveChartButton
								file={file}
								tab={tab}
								statement={statement}
								view={view}
								title={pictureTitle}
								caption={pictureCaption}
								note={card.note}
								chart={picture ?? chart(() => {})}
								sources={(known) =>
									chartSources(file, card.data, (key, end) =>
										factsOf(known, key, end),
									)
								}
							/>
						</>
					)
				}
				chart={
					<div className="grid gap-3">
						{chart((bar) =>
							show(series[bar.series].key, periods[bar.period].end),
						)}
						{first !== undefined && showsHint && (
							<CardNote
								note={
									<span className="print:hidden">
										Click or tap a bar to see the filed facts behind its value.
									</span>
								}
							/>
						)}
					</div>
				}
			/>
			{sheet}
		</>
	);
}
