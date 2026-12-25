import {
	ChartCard,
	type ChartSeriesProps,
} from "@/components/company/ChartCard";
import { PeriodBarChart } from "@/components/company/PeriodBarChart";
import type { DayUsage } from "@/lib/usage/gateway";

const CALLS = new Intl.NumberFormat("en-US");
const SHORT_CALLS = new Intl.NumberFormat("en-US", { notation: "compact" });
const DAY = new Intl.DateTimeFormat("en-GB", {
	day: "numeric",
	month: "short",
	timeZone: "UTC",
});
const WEEKDAY = new Intl.DateTimeFormat("en-GB", {
	weekday: "long",
	timeZone: "UTC",
});

/**
 * The API calls per day as bars, with the last day in ink. The "Data" button swaps
 * the bars for a table.
 */
export function UsageChart({
	days,
}: {
	/** The oldest day first. */
	days: readonly DayUsage[];
}) {
	const data = toChart(days);

	return (
		<ChartCard
			title={`Last ${days.length} days`}
			caption="API calls per day, UTC"
			note="Calls that the API refused do not count."
			data={data}
			chart={
				<PeriodBarChart
					{...data}
					label={`API calls per day over the last ${days.length} days`}
					emphasizeLatest
					formatTick={callsTick}
				/>
			}
		/>
	);
}

function toChart(days: readonly DayUsage[]): ChartSeriesProps {
	return {
		periods: days.map(({ day }) => {
			const date = new Date(day);
			return {
				label: DAY.format(date),
				end: day,
				months: WEEKDAY.format(date),
			};
		}),
		series: [
			{
				key: "calls",
				name: "API calls",
				points: days.map(({ calls }) => ({ value: calls })),
				format: (calls) => CALLS.format(calls),
			},
		],
	};
}

/** Writes a value tick, such as `200` or `1.5K`. A tick such as `0.5` gets no text, because a call is whole. */
export function callsTick(calls: number): string {
	return Number.isInteger(calls) ? SHORT_CALLS.format(calls) : "";
}
