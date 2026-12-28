import type { IsoDate } from "../company/types";
import type { FailedUsageRequest } from "./errors";

/** The API calls of one day in UTC. */
export interface DayUsage {
	/** The day, such as `2026-12-24`. */
	readonly day: IsoDate;
	/** The calls that the API answered. A call that it refused does not count. */
	readonly calls: number;
}

/** The API calls of the account. */
export interface ApiUsage {
	/**
	 * The last 30 days, the oldest first and today last. A day without a call is
	 * in the list with 0 calls. All keys and connected apps of the account count
	 * together, and calls of the website do not count.
	 */
	readonly days: readonly DayUsage[];
	/**
	 * The most calls that the account can make in one day in UTC, or `null` if its
	 * plan has no API calls. The calls of today count toward it. The backend sends
	 * the number.
	 */
	readonly dailyLimit: number | null;
	/** The most calls in one minute, or `null` if the plan has no API calls. */
	readonly minuteLimit: number | null;
	/** When the count of today starts again at 0. */
	readonly resetsAt: Date;
}

/**
 * The app's port for the API calls of the signed-in account, in the app's own
 * vocabulary.
 */
export interface UsageGateway {
	/**
	 * Resolves the calls of the last 30 days. A plan without API calls also
	 * resolves, with `dailyLimit` as `null`. Rejects with a
	 * {@link FailedUsageRequest} when the request does not complete.
	 */
	readUsage(): Promise<ApiUsage>;
}
