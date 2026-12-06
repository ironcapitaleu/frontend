import { formatInUnit } from "../../../components/company/format";
import { formatSignedRatio } from "../../../components/screener/format";
import { BRIDGE_COLOR, type BridgeRow } from "./cashBridge";
import { stepRatio } from "./shareBridge";
import { type ShareCountCard, signed } from "./shareholderReturnsCards";

/** A fall in shares draws in `positive`, a rise in `negative`. */
export const CHANGE_COLORS = {
	below: "var(--positive)",
	above: "var(--negative)",
};

/** The change in shares over a picked range. */
export interface RangeChange {
	readonly shares: number;
	/** The change as a fraction of the first count, or `null` when that count is not above zero. */
	readonly ratio: number | null;
	readonly from: string;
	readonly to: string;
}

/**
 * Returns the change in shares from the count at `first` to the count at
 * `last` of card 4.1, or `null` when either count is missing.
 */
export function rangeChange(
	card: ShareCountCard,
	first: number,
	last: number,
): RangeChange | null {
	const [series] = card.levels.series;
	const start = series?.points[first]?.value ?? null;
	const end = series?.points[last]?.value ?? null;
	if (start === null || end === null) return null;
	return {
		shares: end - start,
		ratio: start > 0 ? (end - start) / start : null,
		from: card.levels.periods[first].label,
		to: card.levels.periods[last].label,
	};
}

/** A fall in shares takes `positive`, a rise `negative`, and no change `muted-foreground`. */
export function signColor(shares: number): string {
	if (shares === 0) return BRIDGE_COLOR.total;
	return shares < 0 ? CHANGE_COLORS.below : CHANGE_COLORS.above;
}

/** A count takes `chart-1`, as the shares of card 4.1 do, and a step the color of its sign. */
export function bridgeRowColor(row: BridgeRow): string {
	return row.total ? "var(--chart-1)" : signColor(row.value);
}

/** Writes a count in full figures, and a step with its change in percent, such as `−120M · −0.79%`. */
export function describeRow(row: BridgeRow): string {
	if (row.total) return formatInUnit(row.value, "shares");
	const ratio = stepRatio(row);
	const shares = signed(formatInUnit(row.value, "shares"));
	return ratio === null ? shares : `${shares} · ${formatSignedRatio(ratio)}`;
}

/** Writes a change for a screen reader, such as `−11.5%, −1.9B shares, Q4 FY2021 to Q4 FY2026`. */
export function describeChange(change: RangeChange): string {
	return [
		change.ratio === null ? null : formatSignedRatio(change.ratio),
		`${signed(formatInUnit(change.shares, "shares"))} shares`,
		`${change.from} to ${change.to}`,
	]
		.filter((part) => part !== null)
		.join(", ");
}
