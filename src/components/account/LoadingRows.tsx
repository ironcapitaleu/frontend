import { Skeleton } from "@/components/ui/skeleton";

/** Three gray rows that hold the place of a list during its load. */
export function LoadingRows({
	label,
}: {
	/** Says what loads. A screen reader reads it. */
	label: string;
}) {
	return (
		<div role="status" aria-label={label}>
			{["w-2/3", "w-1/2", "w-3/5"].map((width) => (
				<div key={width} className="flex h-14 items-center justify-between">
					<Skeleton className={`h-4 ${width}`} />
					<Skeleton className="h-8 w-18" />
				</div>
			))}
		</div>
	);
}
