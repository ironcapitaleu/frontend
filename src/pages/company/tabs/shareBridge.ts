import type { ShareCount } from "../../../lib/company/companyFile";
import {
	type Bridge,
	type BridgeAxis,
	type BridgeRow,
	bridgeRows,
	Running,
} from "./cashBridge";
import { YEAR_DAYS } from "./chartSeries";
import { type CountSpacing, daysBetween } from "./shareCounts";

/** The longest range, in quarters, whose bridge takes one row per quarter. A longer range takes one row per fiscal year. */
export const QUARTER_ROWS = 8;

/** The mean length of a quarter in days, to count the quarters of a step that is not one period long. */
const QUARTER_DAYS = 365.25 / 4;

/** The room below the lowest count on the axis of the bridge, as a multiple of the spread of the counts. */
const LOW_ROOM = 0.9;
/** The room above the highest count, as a multiple of the spread of the counts. */
const HIGH_ROOM = 0.08;

/**
 * Returns the share count bridge from the count at `first` to the count at
 * `last` of `counts`, oldest first, or `null` when the places do not name two
 * counts in order. The bridge starts at the first count, steps by each
 * change, and ends at the last count. A range of up to {@link QUARTER_ROWS}
 * quarters takes one step per quarter. A longer range takes one step per
 * fiscal year, and a year that the range holds in part names its quarters,
 * such as `FY2021 (2 q)`. Two counts further apart than `spacing` allows leave
 * a gap: their step names both ends, such as `Q1 FY2021 → Q3 FY2021`, and
 * keeps its own row in a bridge of years. Yearly counts take one step per year.
 */
export function shareBridge(
	counts: readonly ShareCount[],
	first: number,
	last: number,
	spacing: CountSpacing,
): Bridge | null {
	const start = counts[first];
	const end = counts[last];
	if (start === undefined || end === undefined || first >= last) return null;
	const steps = new Running();
	const rows = [
		steps.total("start", start.period.label, "shares", start.sharesOutstanding),
		...shareSteps(counts, first, last, spacing).map(({ key, label, value }) =>
			steps.step(key, label, "shares", value),
		),
	];
	return {
		period: end.period,
		derived: false,
		sections: [
			{
				key: "shares",
				label: null,
				total: end.sharesOutstanding - start.sharesOutstanding,
				rows,
			},
		],
		closing: [
			steps.total("end", end.period.label, "shares", end.sharesOutstanding),
		],
		...steps.extent(),
	};
}

/**
 * Returns the place where the bridge starts when the reader picks no range:
 * the first count of the latest four quarters. If that span holds one count
 * only, the bridge starts one count earlier, because it needs two.
 */
export function latestYearStart(counts: readonly ShareCount[]): number {
	const last = counts.length - 1;
	const start = counts.findIndex(
		({ period }) =>
			daysBetween(period.endsOn, counts[last].period.endsOn) <= YEAR_DAYS.most,
	);
	return Math.max(0, Math.min(start, last - 1));
}

/** One step of the bridge before it takes its place. */
interface ShareStep {
	readonly key: string;
	readonly label: string;
	readonly value: number;
	readonly quarters: number;
	/** Whether the step spans a gap in the file. */
	readonly gap: boolean;
	/** The fiscal year of the step in a bridge of years, such as `FY2026`. */
	readonly year?: string;
}

function shareSteps(
	counts: readonly ShareCount[],
	first: number,
	last: number,
	spacing: CountSpacing,
): ShareStep[] {
	const steps = counts.slice(first + 1, last + 1).map((count, index) => {
		const before = counts[first + index];
		const days = daysBetween(before.period.endsOn, count.period.endsOn);
		const gap = days > spacing.mostDays;
		const isOnePeriod = !gap && days >= spacing.leastDays;
		return {
			key: count.period.endsOn,
			label: gap
				? `${before.period.label} → ${count.period.label}`
				: count.period.label,
			value: count.sharesOutstanding - before.sharesOutstanding,
			quarters: isOnePeriod
				? spacing.quarters
				: Math.max(1, Math.round(days / QUARTER_DAYS)),
			gap,
		};
	});
	const span = steps.reduce((sum, step) => sum + step.quarters, 0);
	if (span <= QUARTER_ROWS) return steps;
	const years: ShareStep[] = [];
	for (const step of steps) {
		// A step across a gap in the file keeps its own row, since its quarters fall in more than one year.
		const year = step.gap ? null : fiscalYear(step.label);
		const open = years[years.length - 1];
		if (year !== null && open?.year === year) {
			years[years.length - 1] = {
				...open,
				value: open.value + step.value,
				quarters: open.quarters + step.quarters,
			};
		} else {
			years.push(year === null ? step : { ...step, label: year, year });
		}
	}
	return years.map((step) =>
		step.year !== undefined && step.quarters < 4
			? { ...step, label: `${step.label} (${step.quarters} q)` }
			: step,
	);
}

/** Returns the fiscal year of a period label, such as `FY2026` from `Q3 FY2026` or from `FY2026`. */
function fiscalYear(label: string): string {
	return label.split(" ").at(-1) ?? label;
}

/**
 * Returns the axis of a share count bridge. It starts well below the lowest
 * count, so each step shows, and the bars of the counts end in a break mark.
 */
export function shareBridgeAxis(bridge: Bridge): BridgeAxis {
	const ends = bridgeRows(bridge).flatMap((row) =>
		row.fromZero ? [row.to] : [row.from, row.to],
	);
	const low = Math.min(...ends);
	const high = Math.max(...ends);
	const spread = high - low || Math.abs(high) || 1;
	return { low: low - spread * LOW_ROOM, high: high + spread * HIGH_ROOM };
}

/** Returns the change of a step as a fraction of the count before it, or `null` for a count or a count before of zero or less. */
export function stepRatio(row: BridgeRow): number | null {
	return row.fromZero || row.from <= 0 ? null : row.value / row.from;
}
