import * as React from "react";

import { cn } from "../../../lib/utils";
import { ChartFactsCard, FactsCard } from "./FactsCard";
import type { TabPanelProps } from "./index";
import { OverviewChart } from "./OverviewChart";
import { overviewCards } from "./overviewCards";
import { shareFacts } from "./shareFacts";

/**
 * The panel of Overview (DESIGN.md §8 "Overview"): cards 1.1 to 1.8 on the
 * company file, in the view of the Annual / Quarterly switch above them. Card
 * 1.6 shows every balance sheet date in either view, and card 1.8 every fiscal
 * year. On a desktop the cards fill two columns, and cards 1.1 and 1.8 take
 * both. Below 1024 px they stack in the order of their numbers. Each value
 * opens its filed facts.
 */
export function OverviewPanel({ file, period }: TabPanelProps) {
	const cards = React.useMemo(
		() => overviewCards(file, period),
		[file, period],
	);
	return (
		<div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
			{cards.map((card) =>
				card.number === "1.6" ? (
					<ChartFactsCard
						key={card.number}
						card={card}
						tab="overview"
						view={period}
						opensOnBarClick={false}
						chart={() => <OverviewChart card={card} />}
						file={file}
						factsOf={(known, _, end) => shareFacts(file, known, end)}
					/>
				) : (
					<FactsCard
						key={card.number}
						card={card}
						chart={(onBarClick) => (
							<OverviewChart card={card} onBarClick={onBarClick} />
						)}
						file={file}
						tab="overview"
						view={card.isAnnualOnly ? "annual" : period}
						className={cn(card.span === 2 && "lg:col-span-2")}
					/>
				),
			)}
		</div>
	);
}
