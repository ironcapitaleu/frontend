import { MISSING, MISSING_INK } from "../../../components/screener/format";
import type { LeadFigure } from "./capitalStructureCards";

/** The columns of {@link LeadFigures} from 640 px, by the count of figures. */
const WIDE_COLUMNS: Readonly<Record<number, string>> = {
	3: "sm:grid-cols-3",
	4: "sm:grid-cols-4",
	5: "sm:grid-cols-5",
};

/**
 * The figures above a chart, such as the debt due within one, three and five
 * years above the ladder, or the classes above card 5.6. Two columns on a
 * phone, and from 640 px one column per figure, five at most.
 */
export function LeadFigures({ figures }: { figures: readonly LeadFigure[] }) {
	return (
		<dl
			className={`mb-6 grid grid-cols-2 border-y border-border ${WIDE_COLUMNS[figures.length] ?? ""}`}
		>
			{figures.map((figure) => (
				<div
					key={figure.label}
					className="flex flex-col gap-1 border-border py-3 pr-3 [&:nth-child(even)]:border-l [&:nth-child(even)]:pl-3 sm:[&:not(:first-child)]:border-l sm:[&:not(:first-child)]:pl-4"
				>
					<dt className="text-sm text-muted-foreground">{figure.label}</dt>
					<dd
						className={`font-monospace text-xl font-medium ${figure.value === MISSING ? MISSING_INK : ""}`}
					>
						{figure.value}
					</dd>
					<dd className="text-sm">{figure.note}</dd>
				</div>
			))}
		</dl>
	);
}
