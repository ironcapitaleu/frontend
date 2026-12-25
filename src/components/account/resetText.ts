const HOUR_IN_MS = 60 * 60 * 1000;

const TIME = new Intl.DateTimeFormat("en-GB", {
	hour: "2-digit",
	minute: "2-digit",
	timeZone: "UTC",
});

/** Writes a time in UTC, such as `00:00 UTC`. */
export const utcTime = (time: Date): string => `${TIME.format(time)} UTC`;

/**
 * Writes how long it takes from `now` until `time`, to the nearest hour, such as
 * `in 9 hours`. Under one hour, or if `time` is over, it writes
 * `in less than an hour`.
 */
export function timeUntil(time: Date, now: Date): string {
	const hours = (time.getTime() - now.getTime()) / HOUR_IN_MS;
	if (hours < 1) return "in less than an hour";
	const rounded = Math.round(hours);
	return rounded === 1 ? "in 1 hour" : `in ${rounded} hours`;
}
