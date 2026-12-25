import {
	companiesShown,
	describeActiveFilters,
	filterRows,
} from "../../components/screener/screener.logic";
import type { ScreenerRow } from "../screener/source";
import type { ScreenSettings } from "./screenSettings";

/**
 * Says in words which companies a screen shows, such as `Revenue growth at least
 * 10% · Net margin at least 20%`, or `No filters`.
 */
export function describeScreen({
	filters,
	includeStoppedFilers,
}: ScreenSettings): string {
	const parts = describeActiveFilters(filters).map(({ field, label, value }) =>
		field === "search" ? `${label} “${value}”` : `${label} ${inWords(value)}`,
	);
	if (includeStoppedFilers) parts.push("With companies that stopped filing");
	return parts.length === 0 ? "No filters" : parts.join(" · ");
}

/** The range with words for its sign, such as `at least 20%` for `≥ 20%`. */
const inWords = (range: string) =>
	range.replace("≥", "at least").replace("≤", "at most");

/** Counts the companies of `rows` that the screen shows. */
export function countScreenCompanies(
	{ filters, includeStoppedFilers }: ScreenSettings,
	rows: readonly ScreenerRow[],
): number {
	return filterRows(companiesShown(rows, includeStoppedFilers), filters).length;
}
