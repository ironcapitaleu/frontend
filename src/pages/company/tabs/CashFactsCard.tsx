import * as React from "react";

import { ChartCard } from "../../../components/company/ChartCard";
import { PeriodBarChart } from "../../../components/company/PeriodBarChart";
import { ValueFactsSheet } from "../../../components/company/ValueFactsSheet";
import { Button } from "../../../components/ui/button";
import type { CompanyFile } from "../../../lib/company/companyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import type { OverviewCard } from "./overviewCards";
import { CASH_FIGURES, valueFacts } from "./valueFacts";

/**
 * Card 1.4 of Overview: free cash flow against shareholder returns, whose
 * values open their filed facts in a {@link ValueFactsSheet}. A click or a tap
 * on a bar opens the view of its value. The "Facts" button opens the view of
 * the latest free cash flow, and its selects reach each other value, so the
 * keyboard opens every value too. A chart without a value has no "Facts"
 * button.
 */
export function CashFactsCard({
	card,
	file,
	view,
}: {
	card: OverviewCard;
	file: CompanyFile;
	view: PeriodView;
}) {
	const [open, setOpen] = React.useState(false);
	const [figureKey, setFigureKey] = React.useState(CASH_FIGURES[0].key);
	const [chosenEnd, setChosenEnd] = React.useState<string | null>(null);
	const { periods, series } = card.data;
	const figure =
		CASH_FIGURES.find(({ key }) => key === figureKey) ?? CASH_FIGURES[0];
	const hasValue = (index: number) =>
		series.some(({ points }) => points[index].value !== null);
	const choices = periods
		.filter((_, index) => hasValue(index))
		.map(({ end, label }) => ({ key: end, label }))
		.reverse();
	// The other period view has other periods, so a choice can be missing.
	const end =
		choices.find(({ key }) => key === chosenEnd)?.key ?? choices[0]?.key;
	const show = (key: string, periodEnd: string | null) => {
		setFigureKey(key);
		setChosenEnd(periodEnd);
		setOpen(true);
	};
	return (
		<>
			<ChartCard
				number={card.number}
				title={card.title}
				caption={card.caption}
				note={
					end !== undefined && (
						<span className="print:hidden">
							Click or tap a bar to see the filed facts behind its value.
						</span>
					)
				}
				data={card.data}
				className="min-w-0"
				actions={
					end !== undefined && (
						<Button
							variant="outline"
							size="sm"
							className="btn-tactile print:hidden"
							aria-haspopup="dialog"
							onClick={() => show(CASH_FIGURES[0].key, null)}
						>
							Facts
						</Button>
					)
				}
				chart={
					<PeriodBarChart
						periods={periods}
						series={series}
						label={card.label}
						onBarClick={(bar) =>
							show(series[bar.series].key, periods[bar.period].end)
						}
					/>
				}
			/>
			{end !== undefined && (
				<ValueFactsSheet
					open={open}
					onOpenChange={setOpen}
					facts={valueFacts(file, view, figure, end)}
					figures={CASH_FIGURES.map(({ key, name }) => ({ key, label: name }))}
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
