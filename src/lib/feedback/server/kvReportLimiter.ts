import type { ReportLimiter } from "./ports";

/** The part of a Workers KV namespace that the limiter uses. */
export interface CountStore {
	get(key: string): Promise<string | null>;
	put(
		key: string,
		value: string,
		options: { expirationTtl: number },
	): Promise<void>;
}

/** The reports one visitor sends in one hour, at most. */
export const REPORTS_PER_HOUR = 5;
/** The reports one visitor sends in one UTC day, at most. */
export const REPORTS_PER_DAY = 20;

const WINDOWS = [
	{ name: "hour", seconds: 3600, limit: REPORTS_PER_HOUR },
	{ name: "day", seconds: 86400, limit: REPORTS_PER_DAY },
] as const;

/**
 * A {@link ReportLimiter} that counts in Workers KV. Each window has one key per visitor and
 * window number, such as `hour:<visitor ID>:<floor(unix seconds / 3600)>`. The key expires after
 * one window length, so a new window starts at zero.
 *
 * A failed read or write allows the report: KV refuses writes past the daily write limit of the
 * free tier, and a report beats a count.
 *
 * @param store - The KV namespace bound as `FEEDBACK_LIMITS`, or `null` where none is bound.
 */
export function kvReportLimiter(store: CountStore | null): ReportLimiter {
	return {
		allow: async (visitorId, nowSeconds) => {
			if (store === null) {
				return true;
			}
			try {
				return await countInEachWindow(store, visitorId, nowSeconds);
			} catch {
				return true;
			}
		},
	};
}

async function countInEachWindow(
	store: CountStore,
	visitorId: string,
	nowSeconds: number,
): Promise<boolean> {
	const counts = await Promise.all(
		WINDOWS.map(async (window) => {
			const key = `${window.name}:${visitorId}:${Math.floor(nowSeconds / window.seconds)}`;
			const count = Number((await store.get(key)) ?? "0");
			return { window, key, count };
		}),
	);
	if (counts.some(({ window, count }) => count >= window.limit)) {
		return false;
	}
	await Promise.all(
		counts.map(({ window, key, count }) =>
			store.put(key, String(count + 1), { expirationTtl: window.seconds }),
		),
	);
	return true;
}
