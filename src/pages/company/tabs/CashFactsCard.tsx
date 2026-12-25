import * as React from "react";

import { CardNote, ChartCard } from "../../../components/company/ChartCard";
import { PeriodBarChart } from "../../../components/company/PeriodBarChart";
import { ValueFactsSheet } from "../../../components/company/ValueFactsSheet";
import { Button } from "../../../components/ui/button";
import { useValueOrigins } from "../../../hooks/useValueOrigins";
import type {
	CompanyFile,
	ValueOrigin,
} from "../../../lib/company/companyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import type { OverviewCard } from "./overviewCards";
import { CASH_FIGURES, valueFacts } from "./valueFacts";

const NO_ORIGINS: readonly ValueOrigin[] = [];

/**
 * Card 1.4 of Overview: free cash flow against shareholder returns, whose
 * values open their filed facts in a {@link ValueFactsSheet}. A click or a tap
 * on a bar opens the view of its value. The "Facts" button opens the view of
 * the latest free cash flow, or of the latest repurchases and dividends when
 * the company has no free cash flow. The selects of the view reach each other
 * value, so the keyboard opens every value too. A chart without a value has no
 * "Facts" button. The card loads the facts when the view opens for the first time.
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
	const [wanted, setWanted] = React.useState(false);
	const { state, retry } = useValueOrigins(file.company.cik, wanted);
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
	// A bank has no free cash flow, so the first figure with a value opens.
	const latest = series
		.map(({ key, points }) => ({
			key,
			end: periods.filter((_, index) => points[index].value !== null).at(-1)
				?.end,
		}))
		.find((value) => value.end !== undefined);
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
				data={card.data}
				className="min-w-0"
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
						<PeriodBarChart
							periods={periods}
							series={series}
							label={card.label}
							onBarClick={(bar) =>
								show(series[bar.series].key, periods[bar.period].end)
							}
						/>
						{end !== undefined && (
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
