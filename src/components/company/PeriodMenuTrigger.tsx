import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

import { SELECT_TRIGGER_CLASS } from "@/components/ui/select/triggerClass";
import { cn } from "@/lib/utils";
import { TALL_SELECT } from "./cardControls";
import type { PeriodMenuProps } from "./PeriodMenu";

/** The props of {@link PeriodMenuTrigger}. */
type PeriodMenuTriggerProps = Omit<
	ComponentProps<"button">,
	"value" | "onChange"
> &
	Pick<PeriodMenuProps, "label" | "periods" | "value">;

/** The button of `PeriodMenu`. It names the chosen period. */
export function PeriodMenuTrigger({
	label,
	periods,
	value,
	className,
	...props
}: PeriodMenuTriggerProps) {
	return (
		<button
			type="button"
			role="combobox"
			aria-expanded={false}
			aria-label={label}
			data-size="default"
			className={cn(
				SELECT_TRIGGER_CLASS,
				"btn-tactile font-monospace",
				TALL_SELECT,
				className,
			)}
			{...props}
		>
			<span data-slot="select-value" className="flex flex-1 text-left">
				{periods.find(({ endsOn }) => endsOn === value)?.label ?? value}
			</span>
			<ChevronDown
				aria-hidden="true"
				className="pointer-events-none size-4 text-muted-foreground"
			/>
		</button>
	);
}
