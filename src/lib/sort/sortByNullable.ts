/** The direction a sort orders rows in. */
export type SortDirection = "asc" | "desc";

/**
 * Returns the rows ordered by the number `read` takes from each row. A row
 * whose number is `null` sorts last in both directions. Rows with equal
 * numbers keep their input order.
 *
 * @param rows the rows to order, not mutated
 * @param read the number of a row to sort by
 * @param direction ascending or descending
 */
export function sortByNullable<T>(
	rows: readonly T[],
	read: (row: T) => number | null,
	direction: SortDirection,
): T[] {
	return [...rows].sort((a, b) => {
		const av = read(a);
		const bv = read(b);
		if (av === null && bv === null) return 0;
		if (av === null) return 1;
		if (bv === null) return -1;
		return direction === "asc" ? av - bv : bv - av;
	});
}

/** The sort of a table by one column. */
export interface ColumnSort<Field extends string> {
	readonly field: Field;
	readonly direction: SortDirection;
}

/**
 * Returns the sort after the reader presses the header of `field`. A new
 * column sorts descending, so the largest figure leads. A second press sorts
 * ascending, and a third removes the sort.
 */
export function nextColumnSort<Field extends string>(
	previous: ColumnSort<Field> | null,
	field: Field,
): ColumnSort<Field> | null {
	if (previous === null || previous.field !== field)
		return { field, direction: "desc" };
	if (previous.direction === "desc") return { field, direction: "asc" };
	return null;
}
