import type { CountStore } from "../../../lib/feedback/server/kvReportLimiter";
import type { ReportLimiter } from "../../../lib/feedback/server/ports";

/** A {@link ReportLimiter} fake that allows every report. */
export const alwaysAllowingLimiter: ReportLimiter = {
	allow: async () => true,
};

/** A {@link ReportLimiter} fake that refuses every report. */
export const alwaysRefusingLimiter: ReportLimiter = {
	allow: async () => false,
};

/** A {@link CountStore} fake that keeps its counts in a map, and ignores the expiry. */
export function memoryCountStore(): CountStore & {
	readonly counts: Map<string, string>;
} {
	const counts = new Map<string, string>();
	return {
		counts,
		get: async (key) => counts.get(key) ?? null,
		put: async (key, value) => {
			counts.set(key, value);
		},
	};
}

/** A {@link CountStore} fake whose every read fails, as KV does past its daily limit. */
export const alwaysFailingCountStore: CountStore = {
	get: async () => {
		throw new Error("KV get() limit exceeded for the day");
	},
	put: async () => {
		throw new Error("KV put() limit exceeded for the day");
	},
};
