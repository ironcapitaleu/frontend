import * as React from "react";

import { ChartCard } from "../../../components/company/ChartCard";
import { PeriodBarChart } from "../../../components/company/PeriodBarChart";
import type { TabPanelProps } from "./index";
import { shareholderReturnsCards } from "./shareholderReturnsCards";

/**
 * The panel of Shareholder returns (DESIGN.md §8 "Shareholder Returns"):
 * cards 4.1 to 4.4 on the annual block and the shares of the company file.
 * On a desktop the cards fill two columns. Below 1024 px they stack in the
 * order of their numbers.
 */
export function ShareholderReturnsPanel({ file }: TabPanelProps) {
	const cards = React.useMemo(() => shareholderReturnsCards(file), [file]);
	return (
		<div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
			{cards.map((card) => (
				<ChartCard
					key={card.number}
					number={card.number}
					title={card.title}
					caption={card.caption}
					data={card.data}
					chart={
						<PeriodBarChart
							periods={card.data.periods}
							series={card.data.series}
							label={card.label}
							layout={card.layout}
							emphasizeLatest={card.emphasizesLatest}
							formatTick={card.formatTick}
						/>
					}
					className="min-w-0"
				/>
			))}
		</div>
	);
}
