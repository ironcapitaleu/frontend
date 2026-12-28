import {
	readCount,
	readDate,
	readFlag,
	readList,
	readObject,
	readText,
	readTime,
	requestAccountApi,
} from "../api/accountApi";
import { AuthFailure } from "../auth/errors";
import { FailedUsageRequest } from "./errors";
import type { ApiUsage, DayUsage, SourceUsage, UsageGateway } from "./gateway";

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
				if (error instanceof AuthFailure) {
					throw new FailedUsageRequest(null, error);
				}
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
		sources: readList(usage, "sources").map(toSourceUsage),
		sourcesSince:
			usage.sources_since === null ? null : readDate(usage, "sources_since"),
	};
}

function toDayUsage(entry: unknown): DayUsage {
	const day = readObject(entry);
	return { day: readDate(day, "day"), calls: readCount(day, "calls") };
}

function toSourceUsage(entry: unknown): SourceUsage {
	const source = readObject(entry);
	return {
		key: toKey(source),
		callsToday: readCount(source, "calls_today"),
		calls: readCount(source, "calls"),
		refusedByDailyLimit: readCount(source, "rejected_by_daily_limit"),
		refusedByMinuteLimit: readCount(source, "rejected_by_minute_limit"),
	};
}

/** Returns the API key of `source`, or `null` for the connected apps. */
function toKey(source: Record<string, unknown>): SourceUsage["key"] {
	const kind = readText(source, "kind");
	if (kind === "connected_apps") return null;
	if (kind !== "api_key") throw new Error("the answer has no valid kind");
	return {
		id: readText(source, "key_id"),
		name: readText(source, "name"),
		isRevoked: readFlag(source, "is_revoked"),
	};
}

/** Returns the limit in `field`, or `null` if the plan has no API calls. */
function readLimit(
	usage: Record<string, unknown>,
	field: string,
): number | null {
	return usage[field] === null ? null : readCount(usage, field);
}
