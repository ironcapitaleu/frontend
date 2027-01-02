import { Select as SelectPrimitive } from "@base-ui/react/select";

import { Select, SelectContent, SelectItem } from "@/components/ui/select";
import type { PopupProps } from "@/lib/pages/popupOnDemand";
import type { PeriodMenuProps } from "./PeriodMenu";
import { PeriodMenuTrigger } from "./PeriodMenuTrigger";

/** The button and the list of `PeriodMenu`. */
export default function PeriodMenuPopup({
	label,
	periods,
	value,
	onChange,
	triggerRef,
}: PeriodMenuProps & PopupProps) {
	return (
		<Select value={value} onValueChange={(next) => onChange(String(next))}>
			<SelectPrimitive.Trigger
				ref={triggerRef}
				render={
					<PeriodMenuTrigger label={label} periods={periods} value={value} />
				}
			/>
			<SelectContent>
				{periods.map((period) => (
					<SelectItem key={period.endsOn} value={period.endsOn}>
						{period.label}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}
