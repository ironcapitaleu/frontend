import * as React from "react";

import { CardNote, ChartCard } from "../../../components/company/ChartCard";
import type { PeriodBarChartProps } from "../../../components/company/PeriodBarChart";
import { ValueFactsSheet } from "../../../components/company/ValueFactsSheet";
import { Button } from "../../../components/ui/button";
import { useValueOrigins } from "../../../hooks/useValueOrigins";
import type {
	CompanyFile,
	ValueOrigin,
} from "../../../lib/company/companyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import { cn } from "../../../lib/utils";
import type { OverviewCard } from "./overviewCards";
import { factsFigures, valueFacts } from "./valueFacts";

const NO_ORIGINS: readonly ValueOrigin[] = [];

/**
 * A card of a chart whose values open their filed facts in a
 * {@link ValueFactsSheet}. A click or a tap on a bar opens the view of its
 * value. A line chart has only the "Facts" button. The button opens the view of
 * the latest value of the first series, or of the next series when the first
 * one has no value. The selects of the view reach each other value, so the
 * keyboard opens every value too. A bar chart of two or more series names the
 * click in a hint under the chart. A chart without a value has no "Facts"
 * button. The card loads the facts when the view opens for the first time. Each
 * series of `card` needs a figure in {@link factsFigures}.
 */
export function FactsCard({
	card,
	chart,
	file,
	view,
	className,
}: {
	card: Pick<OverviewCard, "number" | "title" | "caption" | "form" | "data"> &
		Partial<Pick<OverviewCard, "note" | "tableSeries">>;
	/** Draws the chart. A bar chart calls `onBarClick` with the bar that opens. */
	chart: (
		onBarClick: NonNullable<PeriodBarChartProps["onBarClick"]>,
	) => React.ReactNode;
	file: CompanyFile;
	view: PeriodView;
	className?: string;
}) {
	const [open, setOpen] = React.useState(false);
	const [wanted, setWanted] = React.useState(false);
	const { state, retry } = useValueOrigins(file, wanted);
	const [figureKey, setFigureKey] = React.useState<string | null>(null);
	const [chosenEnd, setChosenEnd] = React.useState<string | null>(null);
	const { periods, series } = card.data;
	const figures = factsFigures(series);
	// The other period view can draw another debt line, so a figure can be missing.
	const figure = figures.find(({ key }) => key === figureKey) ?? figures[0];
	const hasValue = (index: number) =>
		series.some(({ points }) => points[index].value !== null);
	const choices = periods
		.filter((_, index) => hasValue(index))
		.map(({ end, label }) => ({ key: end, label }))
		.reverse();
	// The other period view has other periods, so a choice can be missing.
	const end =
		choices.find(({ key }) => key === chosenEnd)?.key ?? choices[0]?.key;
	// The first series can have no value, such as the free cash flow of a bank.
	const latest = series
		.map(({ key, points }) => ({
			key,
			end: periods.filter((_, index) => points[index].value !== null).at(-1)
				?.end,
		}))
		.find((value) => value.end !== undefined);
	// A chart of one series gets a legend only in the quarterly view. With the hint, it
	// then grows past its neighbor, and a press on the switch moves the page.
	const showsHint = card.form === "bars" && series.length > 1;
	const show = (key: string, periodEnd: string | null) => {
		setFigureKey(key);
		setChosenEnd(periodEnd);
		setWanted(true);
		setOpen(true);
	};
	return (
		<>
			<ChartCard
				number={card.number}
				title={card.title}
				caption={card.caption}
				note={card.note}
				data={{ periods, series: [...series, ...(card.tableSeries ?? [])] }}
				className={cn("min-w-0", className)}
				actions={
					latest !== undefined && (
						<Button
							variant="outline"
							size="sm"
							className="btn-tactile print:hidden"
							aria-haspopup="dialog"
							onClick={() => show(latest.key, latest.end ?? null)}
						>
							Facts
						</Button>
					)
				}
				chart={
					<div className="grid gap-3">
						{chart((bar) =>
							show(series[bar.series].key, periods[bar.period].end),
						)}
						{end !== undefined && showsHint && (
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
			{end !== undefined && (
				<ValueFactsSheet
					open={open}
					onOpenChange={setOpen}
					status={state.status}
					onRetry={retry}
					facts={valueFacts(
						file,
						state.status === "loaded" ? state.origins : NO_ORIGINS,
						view,
						figure,
						end,
					)}
					figures={figures.map(({ key, name }) => ({
						key,
						label: series.find((one) => one.key === key)?.name ?? name,
					}))}
					figure={figure.key}
					onFigure={setFigureKey}
					periods={choices}
					period={end}
					onPeriod={setChosenEnd}
				/>
			)}
		</>
	);
}
