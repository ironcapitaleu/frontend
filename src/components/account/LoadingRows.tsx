import { Skeleton } from "@/components/ui/skeleton";

/** Gray rows that hold the place of a list during its load. */
export function LoadingRows({
	label,
	count = 3,
}: {
	/** Says what loads. A screen reader reads it. */
	label: string;
	/** The usual number of rows in the list. */
	count?: 2 | 3;
}) {
	return (
		<div role="status" aria-label={label}>
			{["w-2/3", "w-1/2", "w-3/5"].slice(0, count).map((width) => (
				<div key={width} className="flex h-14 items-center justify-between">
					<Skeleton className={`h-4 ${width}`} />
					<Skeleton className="h-8 w-18" />
				</div>
			))}
		</div>
	);
}
