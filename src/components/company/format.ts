import {
	formatMarketCap,
	formatNumber,
	formatPercent,
	formatPrice,
	MISSING,
	toFixedWithMinus,
} from "@/components/screener/format";
import type { Claim, ClaimValue, Unit } from "@/lib/company/types";

/**
 * The fixed first column of a company table below 1024 px. Its card ink lets
 * the scrolled figures pass under it. At 1024 px and wider it has no ink of
 * its own, so the row hover reaches it.
 */
export const FIXED_COLUMN =
	"max-lg:sticky max-lg:left-0 max-lg:z-10 max-lg:bg-card";

/**
 * The fixed first column of a company table below 1024 px. At every width it
 * takes the fill of its row, so the stripe, hover, and selected fills reach it.
 */
export const FIXED_ROW_FILL_COLUMN =
	"max-lg:sticky max-lg:left-0 max-lg:z-10 bg-inherit";

/**
 * The width of a row label: its text, up to a cap that leaves room for the
 * figures. The cap is in px, because 1 rem is 18 px on this site.
 */
export const ROW_LABEL_WIDTH = "w-max max-w-[208px] lg:max-w-[320px]";

/**
 * The text of a row label in a table of figures. A long name, such as the filed
 * name of a class or a segment, wraps, so the fixed first column leaves room
 * for the figures beside it.
 */
export const WRAPPED_ROW_LABEL = `block ${ROW_LABEL_WIDTH} py-2 whitespace-normal wrap-anywhere`;

/**
 * Writes a figure in its unit: `$212.0B` for dollars, `24.5B` for a share
 * count, `18.4` for a ratio, `31.2%` for a percent, which the figure holds
 * as a fraction, and `1993` for a year. A loss takes a true minus, such as
 * `−$4.0B`.
 */
export function formatInUnit(value: number, unit: Unit): string {
	if (unit === "percent") return formatPercent(value * 100);
	if (unit === "ratio") return formatNumber(value);
	if (unit === "year") return String(value);
	const sign = value < 0 ? "−" : "";
	const amount = formatMarketCap(Math.abs(value));
	return `${sign}${unit === "usd" ? amount : amount.slice(1)}`;
}

/**
 * Writes an input of a ratio in its unit, such as `$82.75` for a price or
 * `$212.0B` for dollars. A loss takes a true minus, such as `−$1.20`. A value
 * that is not a number gives {@link MISSING}.
 */
export function formatInput({
	value,
	unit,
}: Pick<Claim, "value" | "unit">): string {
	const amount = Number(value);
	if (typeof value !== "number" || !Number.isFinite(amount)) return MISSING;
	return unit === "usdPerShare"
		? `${amount < 0 ? "−" : ""}${formatPrice(Math.abs(amount))}`
		: formatInUnit(amount, unit);
}

/**
 * Writes a whole share count, such as `−280,000` or `−400`, so a small count
 * never reads as 0. A value that is not a finite number gives {@link MISSING}.
 */
export function formatShares(value: ClaimValue): string {
	return typeof value === "number" && Number.isFinite(value)
		? toFixedWithMinus(value, 0, true)
		: MISSING;
}
