import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

/**
 * The fiscal year switch of Capital structure. One year is always pressed,
 * and a press on another year moves every card that reads one year to it.
 */
export function FiscalYearSwitch({
	years,
	value,
	onChange,
}: {
	/** The years to offer, oldest first, each with its index into the annual periods. */
	years: readonly { readonly index: number; readonly label: string }[];
	/** The index of the pressed year. */
	value: number;
	onChange: (year: number) => void;
}) {
	return (
		<ToggleGroup
			aria-label="Fiscal year"
			variant="outline"
			size="sm"
			className="lg:col-span-2"
			value={[String(value)]}
			onValueChange={(next) => {
				const picked = years.find(({ index }) => String(index) === next[0]);
				if (picked) onChange(picked.index);
			}}
		>
			{years.map(({ index, label }) => (
				<ToggleGroupItem
					key={index}
					value={String(index)}
					className="btn-tactile px-2 font-monospace"
				>
					{label}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	);
}
