import {
	PeriodBarChart,
	type PeriodBarChartProps,
} from "../../../components/company/PeriodBarChart";
import { PeriodLineChart } from "../../../components/company/PeriodLineChart";
import type { OverviewCard } from "./overviewCards";

/**
 * The chart of a card of Overview, as lines or as bars. A click on a bar calls
 * `onBarClick`. A line chart calls nothing, because a click on a line sets it
 * apart from the others.
 */
export function OverviewChart({
	card,
	onBarClick,
}: {
	card: OverviewCard;
	onBarClick?: PeriodBarChartProps["onBarClick"];
}) {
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
			onBarClick={onBarClick}
		/>
	);
}
