import * as React from "react";

import { ChartCard } from "../../../components/company/ChartCard";
import { cn } from "../../../lib/utils";
import { FactsCard } from "./FactsCard";
import type { TabPanelProps } from "./index";
import { OverviewChart } from "./OverviewChart";
import { overviewCards } from "./overviewCards";

/** The cards whose values open their filed facts. */
const FACTS_CARDS: readonly string[] = [
	"1.1",
	"1.2",
	"1.3",
	"1.4",
	"1.5",
	"1.7",
];

/**
 * The panel of Overview (DESIGN.md §8 "Overview"): cards 1.1 to 1.8 on the
 * company file, in the view of the Annual / Quarterly switch above them. Card
 * 1.6 shows every balance sheet date in either view, and card 1.8 every fiscal
 * year. On a desktop the cards fill two columns, and cards 1.1 and 1.8 take
 * both. Below 1024 px they stack in the order of their numbers. A value of a
 * card in {@link FACTS_CARDS} opens its filed facts.
 */
export function OverviewPanel({ file, period }: TabPanelProps) {
	const cards = React.useMemo(
		() => overviewCards(file, period),
		[file, period],
	);
	return (
		<div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
			{cards.map((card) =>
				FACTS_CARDS.includes(card.number) ? (
					<FactsCard
						key={card.number}
						card={card}
						file={file}
						view={period}
						className={cn(card.span === 2 && "lg:col-span-2")}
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
		</div>
	);
}
