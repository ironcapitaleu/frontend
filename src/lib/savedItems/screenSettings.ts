import {
	FIELD_ORDER,
	type FilterState,
	type NumericRowField,
	type Range,
	type SortConfig,
} from "../../components/screener/screener.logic";

/**
 * What a saved screen holds: how the reader set the screener, and no company or
 * figure. It is plain JSON, so it crosses the storage and the network as it is.
 */
export interface ScreenSettings {
	readonly filters: FilterState;
	readonly sort: SortConfig;
	/** The number columns that show, from left to right. */
	readonly columns: readonly NumericRowField[];
	/** Whether the screen shows companies that stopped filing. */
	readonly includeStoppedFilers: boolean;
}

/**
 * Reads `value` as the settings of a screen. Returns `null` if a part is missing
 * or unknown. A screen without one of its filters shows companies that the reader
 * excluded, so no part is left out in silence.
 *
 * It checks the shape only. A range whose lower bound is above the upper bound, or
 * a column that repeats, passes.
 */
export function parseScreenSettings(value: unknown): ScreenSettings | null {
	const parts = ["filters", "sort", "columns", "includeStoppedFilers"] as const;
	if (!hasExactly(value, parts)) return null;
	const { filters, sort, columns, includeStoppedFilers } = value;
	const valid =
		isFilterState(filters) &&
		isSortConfig(sort) &&
		Array.isArray(columns) &&
		columns.every(isField) &&
		typeof includeStoppedFilers === "boolean";
	return valid ? { filters, sort, columns, includeStoppedFilers } : null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

/** Whether `value` is an object with each key of `keys` and no other. */
const hasExactly = <Key extends string>(
	value: unknown,
	keys: readonly Key[],
): value is Record<Key, unknown> =>
	isRecord(value) &&
	Object.keys(value).length === keys.length &&
	keys.every((key) => Object.hasOwn(value, key));

const isFilterState = (value: unknown): value is FilterState =>
	hasExactly(value, ["search", "ranges"]) &&
	typeof value.search === "string" &&
	isRecord(value.ranges) &&
	Object.entries(value.ranges).every(
		([field, range]) => isField(field) && isRange(range),
	);

const isSortConfig = (value: unknown): value is SortConfig =>
	hasExactly(value, ["field", "direction"]) &&
	(value.field === "name" || isField(value.field)) &&
	(value.direction === "asc" || value.direction === "desc");

const isField = (value: unknown): value is NumericRowField =>
	FIELD_ORDER.some((field) => field === value);

const isRange = (value: unknown): value is Range =>
	hasExactly(value, ["min", "max"]) && isBound(value.min) && isBound(value.max);

const isBound = (value: unknown): value is number | null =>
	value === null || Number.isFinite(value);
