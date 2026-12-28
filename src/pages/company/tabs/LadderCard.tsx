import * as React from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TALL_BUTTON } from "../../../components/company/cardControls";
import { ChartCard } from "../../../components/company/ChartCard";
import {
	PeriodBarChart,
	type PeriodBarChartProps,
} from "../../../components/company/PeriodBarChart";
import type {
	CompanyFile,
	CompanyOrigins,
} from "../../../lib/company/companyFile";
import {
	BUCKETS,
	type CapitalCard,
	type LadderLead,
} from "./capitalStructureCards";
import { chartSources } from "./chartSources";
import { ladderFigures } from "./ladderFacts";
import { LeadFigures } from "./LeadFigures";
import { SaveChartButton } from "./SaveChartButton";
import { useFactsSheet } from "./useFactsSheet";
import { type FactsFigure, valueFacts } from "./valueFacts";

/** What card 5.1 counts, under its "?". */
const LADDER_TEXT =
	"The principal of long-term debt that falls due in each fiscal year after the balance sheet date, as the company states it in the notes to its annual report. The bars hold the principal only, not the interest on it.";

/** What the dashed line of card 5.1 shows, under its "?" when the file has cash. */
const CASH_LINE_TEXT =
	"The dashed line is the cash, cash equivalents and short-term investments on the same balance sheet date.";

/**
 * Card 5.1 (DESIGN.md §8 "Capital Structure"): the debt maturity ladder at the end
 * of the fiscal year at `year`. The figures of `lead` stand above it, and a dashed
 * line marks the cash. A click or a tap on a bar opens the filed facts of its bucket.
 * The "Facts" button opens the nearest bucket with a value. The select of the
 * view reaches each other bucket and the cash.
 */
export function LadderCard({
	card,
	lead,
	file,
	year,
}: {
	card: CapitalCard;
	lead: LadderLead | null;
	file: CompanyFile;
	/** The index of the fiscal year of the ladder. */
	year: number;
}) {
	const period = file.financials.annual.periods[year];
	const figures = React.useMemo(() => ladderFigures(file, year), [file, year]);
	const factsOf = (
		{ values }: CompanyOrigins,
		figure: FactsFigure,
		end: string,
	) => valueFacts(file, values, "annual", figure, end);
	const { show, sheet } = useFactsSheet({
		file,
		factsOf,
		figures,
		names: figures,
		periods: [{ key: period.endsOn, label: `end of ${period.label}` }],
	});
	const cashLine = React.useMemo(
		() =>
			lead?.cash == null ? null : { value: lead.cash, label: lead.cashLabel },
		[lead],
	);
	const bars = (controls?: Pick<PeriodBarChartProps, "onBarClick">) => (
		<PeriodBarChart
			periods={card.data.periods}
			series={card.data.series}
			label={card.label}
			reference={cashLine}
			{...controls}
		/>
	);
	return (
		<>
			<ChartCard
				number={card.number}
				title={card.title}
				caption={card.caption}
				data={card.data}
				tableOrder="oldestFirst"
				explainer={
					cashLine === null ? LADDER_TEXT : `${LADDER_TEXT} ${CASH_LINE_TEXT}`
				}
				lead={lead && <LeadFigures figures={lead.figures} />}
				className="min-w-0"
				chart={bars({
					onBarClick: (bar) => show(BUCKETS[bar.period].concept, period.endsOn),
				})}
				actions={
					<>
						<Button
							variant="outline"
							size="sm"
							className={cn("btn-tactile print:hidden", TALL_BUTTON)}
							aria-haspopup="dialog"
							onClick={() => show(figures[0].key, period.endsOn)}
						>
							Facts
						</Button>
						<SaveChartButton
							file={file}
							tab="capitalStructure"
							title={card.title}
							caption={card.caption}
							period={period.label}
							chart={bars()}
							sources={(known) =>
								chartSources(
									file,
									{
										periods: [{ end: period.endsOn }],
										series: figures.map(({ key, value }) => ({
											key,
											points: [{ value }],
										})),
									},
									(key, end) => {
										const figure = figures.find((one) => one.key === key);
										return figure ? factsOf(known, figure, end) : null;
									},
								)
							}
						/>
					</>
				}
			/>
			{sheet}
		</>
	);
}
