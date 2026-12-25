import * as React from "react";

import { ChartCard } from "../../../components/company/ChartCard";
import { PeriodBarChart } from "../../../components/company/PeriodBarChart";
import { PeriodLineChart } from "../../../components/company/PeriodLineChart";
import { SameIndustryCard } from "../../../components/company/SameIndustryCard";
import { cn } from "../../../lib/utils";
import { CashFactsCard } from "./CashFactsCard";
import type { TabPanelProps } from "./index";
import { type OverviewCard, overviewCards } from "./overviewCards";

/**
 * The panel of Overview (DESIGN.md §8 "Overview"): cards 1.1 to 1.8 on the
 * company file, in the view of the Annual / Quarterly switch above them. Card
 * 1.6 shows every balance sheet date in either view, and card 1.8 every fiscal
 * year. On a desktop the cards fill two columns, and cards 1.1, 1.8, and 1.9
 * take both. Below 1024 px they stack in the order of their numbers. A value of
 * card 1.4 opens its filed facts. Card 1.9 links to companies of the same
 * industry, if the file names any.
 */
export function OverviewPanel({ file, period }: TabPanelProps) {
	const cards = React.useMemo(
		() => overviewCards(file, period),
		[file, period],
	);
	return (
		<div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
			{cards.map((card) =>
				card.number === "1.4" ? (
					<CashFactsCard
						key={card.number}
						card={card}
						file={file}
						view={period}
					/>
				) : (
					<ChartCard
						key={card.number}
						number={card.number}
						title={card.title}
						caption={card.caption}
						note={card.note}
						data={{
							periods: card.data.periods,
							series: [...card.data.series, ...card.tableSeries],
						}}
						chart={<OverviewChart card={card} />}
						className={cn("min-w-0", card.span === 2 && "lg:col-span-2")}
					/>
				),
			)}
			<SameIndustryCard
				number="1.9"
				sic={file.company.sic}
				companies={file.sameIndustry}
				className="min-w-0 lg:col-span-2"
			/>
		</div>
	);
}

function OverviewChart({ card }: { card: OverviewCard }) {
	const { periods, series } = card.data;
	return card.form === "lines" ? (
		<PeriodLineChart
			periods={periods}
			series={series}
			label={card.label}
			holdsZero={card.holdsZero}
			formatTick={card.formatTick}
			bounds={card.bounds}
		/>
	) : (
		<PeriodBarChart
			periods={periods}
			series={series}
			label={card.label}
			emphasizeLatest={card.emphasizesLatest}
			formatTick={card.formatTick}
		/>
	);
}
