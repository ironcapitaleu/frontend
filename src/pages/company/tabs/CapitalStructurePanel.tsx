import * as React from "react";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import {
	CardHeading,
	ChartCard,
	type TableOrder,
} from "../../../components/company/ChartCard";
import {
	type ChartReference,
	PeriodBarChart,
	type PeriodBarChartProps,
} from "../../../components/company/PeriodBarChart";
import { MISSING, MISSING_INK } from "../../../components/screener/format";
import type { CompanyFile } from "../../../lib/company/companyFile";
import { SOME_CALCULATED } from "../../../lib/company/sourceLines";
import { capitalRatios } from "./capitalRatios";
import { CapitalRatioStrip } from "./CapitalRatioStrip";
import type { TabPanelProps } from "./index";
import {
	type CapitalCard,
	COST_OF_DEBT_TEXT,
	costOfDebtCard,
	interestCoverageCard,
	LADDER_HEADING,
	type LeadFigure,
	ladderLead,
	maturityLadderCard,
	noLadderLine,
	pinnedYear,
	switchYears,
} from "./capitalStructureCards";
import { hasValues } from "./chartSeries";
import { FactsCard } from "./FactsCard";
import { FiledSharesCard } from "./FiledSharesCard";
import { filedSharesCard } from "./filedShares";
import { FiscalYearSwitch } from "./FiscalYearSwitch";
import { FundingBarsCard, FundingDonutCard } from "./FundingCards";
import { SaveChartButton, type SaveChartButtonProps } from "./SaveChartButton";
import {
	MAX_CLASSES,
	classFigures,
	SHARE_CLASSES_TEXT,
	shareClassesCard,
} from "./shareClasses";
import { useChosenYear } from "./useChosenYear";

/**
 * The panel of Capital structure (DESIGN.md §8 "Capital Structure"): a
 * switch of the latest fiscal years, which opens on the latest, and a strip
 * of six ratios at the chosen fiscal year over both columns, then card
 * 5.1, the debt maturity ladder at the chosen fiscal year end with the sums
 * due within one, three and five years and a line at the cash, cards 5.2 and
 * 5.3, the liabilities and the equity over the years and in the chosen year,
 * card 5.4, the cost of debt with a "?", and card 5.5, the operating income
 * and the free cash flow over the interest expense. Card 5.6 gives the
 * filed share counts by kind and class at the chosen fiscal year. For a file
 * with no filed share counts, it stacks the shares of each class per quarter
 * end. A company without quarters gets one stack per year end. The figures of
 * each class stand above. That stack shows only for a
 * company with two or more classes. Cards 5.2, 5.4 and 5.5, and the stack of
 * card 5.6, draw a band behind the chosen year.
 * The tab has no Annual / Quarterly switch. On a desktop the cards fill two
 * columns, and below 1024 px they stack in the order of their numbers. A
 * company with no ladder at the chosen fiscal year shows one line in card
 * 5.1 that says so.
 */
export function CapitalStructurePanel({ file }: TabPanelProps) {
	const [year, setYear] = useChosenYear(file);
	const years = React.useMemo(() => switchYears(file), [file]);
	const ratios = React.useMemo(() => capitalRatios(file, year), [file, year]);
	const ladder = React.useMemo(
		() => maturityLadderCard(file, year),
		[file, year],
	);
	const lead = React.useMemo(
		() => ladderLead(file, year, ladder),
		[file, year, ladder],
	);
	const cashLine = React.useMemo(
		() =>
			lead?.cash == null ? null : { value: lead.cash, label: lead.cashLabel },
		[lead],
	);
	const cost = React.useMemo(() => costOfDebtCard(file), [file]);
	const coverage = React.useMemo(() => interestCoverageCard(file), [file]);
	const filedShares = React.useMemo(
		() => filedSharesCard(file, year),
		[file, year],
	);
	const classes = React.useMemo(() => shareClassesCard(file), [file]);
	const classLead = React.useMemo(() => classFigures(file, year), [file, year]);
	const pins = React.useMemo(() => pinnedYear(file, year), [file, year]);
	return (
		<div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
			{years.length > 0 && (
				<FiscalYearSwitch years={years} value={year} onChange={setYear} />
			)}
			<CapitalRatioStrip tiles={ratios} />
			{ladder === null ? (
				<NoLadderCard line={noLadderLine(file, year)} />
			) : (
				<CapitalChart
					card={ladder}
					file={file}
					tableOrder="oldestFirst"
					explainer={
						cashLine === null ? LADDER_TEXT : `${LADDER_TEXT} ${CASH_LINE_TEXT}`
					}
					lead={lead && <LeadFigures figures={lead.figures} />}
					reference={cashLine}
					picture={{
						period: file.financials.annual.periods[year]?.label,
						sources: lead?.addsCash ? SOME_CALCULATED : [],
					}}
				/>
			)}
			<FundingBarsCard file={file} pinned={pins} />
			<FundingDonutCard file={file} year={year} />
			<InterestChart
				card={cost}
				file={file}
				explainer={COST_OF_DEBT_TEXT}
				pinned={pins}
			/>
			<InterestChart card={coverage} file={file} pinned={pins} />
			{filedShares && <FiledSharesCard card={filedShares} file={file} />}
			{filedShares === null && classes && (
				<CapitalChart
					card={classes}
					file={file}
					explainer={SHARE_CLASSES_TEXT}
					lead={classLead && <LeadFigures figures={classLead} />}
					pinned={pins}
					// "Other classes" adds the counts of the folded classes.
					picture={{
						sources:
							file.shareClasses.length > MAX_CLASSES ? SOME_CALCULATED : [],
					}}
				/>
			)}
		</div>
	);
}

/** Card 5.4 or 5.5, whose bars open their filed facts. "Facts" opens the chosen fiscal year. */
function InterestChart({
	card,
	file,
	explainer,
	pinned,
}: {
	card: CapitalCard;
	file: CompanyFile;
	explainer?: React.ReactNode;
	pinned: readonly string[];
}) {
	const bars = (
		controls?: Pick<PeriodBarChartProps, "pinned" | "onBarClick">,
	) => (
		<PeriodBarChart
			periods={card.data.periods}
			series={card.data.series}
			label={card.label}
			layout={card.layout}
			formatTick={card.formatTick}
			{...controls}
		/>
	);
	return (
		<FactsCard
			card={{ ...card, form: "bars" }}
			file={file}
			tab="capitalStructure"
			view="annual"
			period={pinned[0]}
			explainer={explainer}
			// The band marks the year of the switch, which the picture does not show.
			picture={bars()}
			chart={(onBarClick) => bars({ pinned, onBarClick })}
		/>
	);
}

/** A bar chart whose values open no filed facts, such as card 5.1. */
function CapitalChart({
	card,
	file,
	tableOrder,
	explainer,
	lead,
	reference,
	pinned,
	picture,
}: {
	card: CapitalCard;
	file: CompanyFile;
	tableOrder?: TableOrder;
	explainer?: React.ReactNode;
	lead?: React.ReactNode;
	reference?: ChartReference | null;
	/** The end dates of the periods that draw a band, such as the chosen fiscal year. */
	pinned?: readonly string[];
	/** What the saved picture says besides the card: its one period, and what its values rest on. */
	picture?: Pick<SaveChartButtonProps, "period" | "sources">;
}) {
	const bars = (controls?: Pick<PeriodBarChartProps, "pinned">) => (
		<PeriodBarChart
			periods={card.data.periods}
			series={card.data.series}
			label={card.label}
			layout={card.layout}
			formatTick={card.formatTick}
			reference={reference}
			{...controls}
		/>
	);
	return (
		<ChartCard
			number={card.number}
			title={card.title}
			caption={card.caption}
			data={{
				periods: card.data.periods,
				series: [...card.data.series, ...(card.tableSeries ?? [])],
			}}
			tableOrder={tableOrder}
			explainer={explainer}
			lead={lead}
			className="min-w-0"
			chart={bars({ pinned })}
			actions={
				hasValues(card.data) && (
					<SaveChartButton
						file={file}
						tab="capitalStructure"
						title={card.title}
						caption={card.caption}
						chart={bars()}
						sources={[]}
						{...picture}
					/>
				)
			}
		/>
	);
}

/** What card 5.1 counts, under its "?". */
const LADDER_TEXT =
	"The principal of long-term debt that falls due in each fiscal year after the balance sheet date, as the company states it in the notes to its annual report. The bars hold the principal only, not the interest on it.";

/** What the dashed line of card 5.1 shows, under its "?" when the file has cash. */
const CASH_LINE_TEXT =
	"The dashed line is the cash, cash equivalents and short-term investments on the same balance sheet date.";

/** The columns of {@link LeadFigures} from 640 px, by the count of figures. */
const WIDE_COLUMNS: Readonly<Record<number, string>> = {
	3: "sm:grid-cols-3",
	4: "sm:grid-cols-4",
	5: "sm:grid-cols-5",
};

/**
 * The figures above a chart, such as the debt due within one, three and five
 * years above the ladder, or the classes above card 5.6. Two columns on a
 * phone, and from 640 px one column per figure, five at most.
 */
function LeadFigures({ figures }: { figures: readonly LeadFigure[] }) {
	return (
		<dl
			className={`mb-6 grid grid-cols-2 border-y border-border ${WIDE_COLUMNS[figures.length] ?? ""}`}
		>
			{figures.map((figure) => (
				<div
					key={figure.label}
					className="flex flex-col gap-1 border-border py-3 pr-3 [&:nth-child(even)]:border-l [&:nth-child(even)]:pl-3 sm:[&:not(:first-child)]:border-l sm:[&:not(:first-child)]:pl-4"
				>
					<dt className="text-sm text-muted-foreground">{figure.label}</dt>
					<dd
						className={`font-monospace text-xl font-medium ${figure.value === MISSING ? MISSING_INK : ""}`}
					>
						{figure.value}
					</dd>
					<dd className="text-sm">{figure.note}</dd>
				</div>
			))}
		</dl>
	);
}

/** Card 5.1 for a company whose chosen fiscal year has no debt maturities. It draws no chart. */
function NoLadderCard({ line }: { line: string }) {
	const titleId = React.useId();
	return (
		<Card role="region" aria-labelledby={titleId} className="min-w-0">
			<CardHeader>
				<CardHeading
					id={titleId}
					number={LADDER_HEADING.number}
					title={LADDER_HEADING.title}
				/>
			</CardHeader>
			<CardContent>
				<Text font="sans" size="sm" className="text-left text-muted-foreground">
					{line}
				</Text>
			</CardContent>
		</Card>
	);
}
