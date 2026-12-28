import type { IsoDate } from "../company/types";
import {
	readCount,
	readList,
	readObject,
	readText,
	readTime,
	requestAccountApi,
} from "../api/accountApi";
import { FailedUsageRequest } from "./errors";
import type { ApiUsage, DayUsage, UsageGateway } from "./gateway";

/** A date without a time, such as `2026-12-24`. */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The real {@link UsageGateway}. It calls `GET /v1/account/usage` of the Arkadic
 * API at `baseUrl`, with the access token of the signed-in user.
 *
 * @param baseUrl - The address of the API, without a slash at the end.
 * @param accessToken - Resolves the access token, or `null` when nobody is signed in.
 * @param send - The `fetch` to call the API with. A test passes a fake one.
 */
export function httpUsageGateway(
	baseUrl: string,
	accessToken: () => Promise<string | null>,
	send?: typeof fetch,
): UsageGateway {
	return {
		readUsage: async () => {
			try {
				const response = await requestAccountApi(
					{ baseUrl, accessToken, send },
					"GET",
					"/usage",
				);
				if (!response.ok) {
					throw new FailedUsageRequest(`HTTP status ${response.status}`);
				}
				return toUsage(readObject(await response.json()).data);
			} catch (error) {
				if (error instanceof FailedUsageRequest) throw error;
				throw new FailedUsageRequest(
					error instanceof Error ? error.message : null,
					error,
				);
			}
		},
	};
}

function toUsage(data: unknown): ApiUsage {
	const usage = readObject(data);
	return {
		days: readList(usage, "days").map(toDayUsage),
		dailyLimit: readLimit(usage, "daily_limit"),
		minuteLimit: readLimit(usage, "minute_limit"),
		resetsAt: readTime(usage, "resets_at"),
	};
}

function toDayUsage(entry: unknown): DayUsage {
	const day = readObject(entry);
	const date = readText(day, "day");
	if (!ISO_DATE.test(date)) throw new Error("the answer has no valid day");
	return { day: date as IsoDate, calls: readCount(day, "calls") };
}

/** Returns the limit in `field`, or `null` if the plan has no API calls. */
function readLimit(
	usage: Record<string, unknown>,
	field: string,
): number | null {
	return usage[field] === null ? null : readCount(usage, field);
}
